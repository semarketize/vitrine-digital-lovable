-- Update create_order function to validate minimum order value instead of quantity
CREATE OR REPLACE FUNCTION public.create_order(
  p_store_id uuid,
  p_customer_type customer_type,
  p_delivery_option delivery_option,
  p_customer_name text,
  p_customer_phone text,
  p_customer_document text,
  p_delivery_address text,
  p_delivery_zip_code text,
  p_subtotal numeric,
  p_shipping_fee numeric,
  p_discount_amount numeric,
  p_coupon_code text,
  p_total_amount numeric,
  p_items jsonb
)
RETURNS TABLE(id uuid, order_number text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_order_id uuid;
  v_order_number text;
  v_has_insufficient_stock boolean;
  v_store_exists boolean;
  v_calculated_subtotal numeric;
  v_price_valid boolean;
  v_valid_discount numeric;
  v_coupon_usage_count integer;
  v_coupon_usage_limit integer;
  v_coupon_active boolean;
  v_coupon_valid_time boolean;
  v_store_minimum_enabled boolean;
  v_store_minimum_value numeric;
BEGIN
  -- 1. Validate store exists
  SELECT EXISTS(
    SELECT 1 FROM stores WHERE stores.id = p_store_id
  ) INTO v_store_exists;
  
  IF NOT v_store_exists THEN
    RAISE EXCEPTION 'Loja inválida';
  END IF;

  -- 2. Validate customer data lengths
  IF length(p_customer_name) > 100 OR 
     length(p_customer_phone) > 20 OR
     length(p_customer_document) > 20 OR
     (p_delivery_address IS NOT NULL AND length(p_delivery_address) > 500) THEN
    RAISE EXCEPTION 'Dados do cliente excedem o tamanho permitido';
  END IF;

  -- 3. Verify all product prices match database and products are active
  SELECT NOT EXISTS(
    SELECT 1
    FROM jsonb_array_elements(p_items) AS item
    JOIN products p ON p.id = (item->>'product_id')::uuid
    WHERE p.current_price != (item->>'unit_price')::numeric
       OR p.is_active = false
       OR p.store_id != p_store_id
  ) INTO v_price_valid;
  
  IF NOT v_price_valid THEN
    RAISE EXCEPTION 'Validação de preços falhou. Por favor, atualize a página e tente novamente.';
  END IF;

  -- 4. Calculate actual subtotal from database prices
  SELECT SUM(p.current_price * (item->>'quantity')::int)
  INTO v_calculated_subtotal
  FROM jsonb_array_elements(p_items) AS item
  JOIN products p ON p.id = (item->>'product_id')::uuid;
  
  -- 5. Verify submitted subtotal matches calculated (allow 1 cent difference for rounding)
  IF ABS(v_calculated_subtotal - p_subtotal) > 0.01 THEN
    RAISE EXCEPTION 'Subtotal não corresponde aos preços atuais';
  END IF;

  -- 6. Check if store has minimum order value enabled and validate
  SELECT minimum_order_enabled, minimum_order_value 
  INTO v_store_minimum_enabled, v_store_minimum_value
  FROM stores WHERE id = p_store_id;
  
  IF v_store_minimum_enabled AND v_store_minimum_value IS NOT NULL THEN
    IF v_calculated_subtotal < v_store_minimum_value THEN
      RAISE EXCEPTION 'Valor mínimo de compra não atingido. Mínimo: R$ %', v_store_minimum_value;
    END IF;
  END IF;

  -- 7. Validate discount if coupon provided
  IF p_coupon_code IS NOT NULL THEN
    -- Lock coupon row to prevent race conditions
    SELECT usage_count, usage_limit, is_active,
           NOW() BETWEEN valid_from AND COALESCE(valid_until, NOW() + interval '100 years')
    INTO v_coupon_usage_count, v_coupon_usage_limit, v_coupon_active, v_coupon_valid_time
    FROM discount_coupons
    WHERE code = p_coupon_code
      AND store_id = p_store_id
    FOR UPDATE;
    
    -- Verify coupon exists
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Cupom inválido';
    END IF;
    
    -- Check if active and within valid time
    IF NOT v_coupon_active OR NOT v_coupon_valid_time THEN
      RAISE EXCEPTION 'Cupom inválido ou expirado';
    END IF;
    
    -- Check usage limit
    IF v_coupon_usage_limit IS NOT NULL AND v_coupon_usage_count >= v_coupon_usage_limit THEN
      RAISE EXCEPTION 'Limite de uso do cupom excedido';
    END IF;
    
    -- Calculate valid discount amount
    SELECT 
      CASE 
        WHEN discount_type = 'percentage' THEN
          LEAST(
            v_calculated_subtotal * (discount_value / 100), 
            COALESCE(max_discount_amount, v_calculated_subtotal)
          )
        WHEN discount_type = 'fixed' THEN
          LEAST(discount_value, v_calculated_subtotal)
      END
    INTO v_valid_discount
    FROM discount_coupons
    WHERE code = p_coupon_code
      AND store_id = p_store_id;
    
    -- Verify discount amount matches (allow 1 cent difference for rounding)
    IF ABS(v_valid_discount - p_discount_amount) > 0.01 THEN
      RAISE EXCEPTION 'Valor de desconto inválido';
    END IF;
    
    -- Increment coupon usage immediately (within same transaction)
    UPDATE discount_coupons
    SET usage_count = usage_count + 1
    WHERE code = p_coupon_code
      AND store_id = p_store_id;
  END IF;

  -- 8. Validate stock before processing
  SELECT EXISTS (
    SELECT 1
    FROM products p
    JOIN (
      SELECT (i->>'product_id')::uuid as product_id, SUM((i->>'quantity')::int) as qty
      FROM jsonb_array_elements(p_items) i
      GROUP BY 1
    ) s ON s.product_id = p.id
    WHERE p.stock_quantity IS NOT NULL AND p.stock_quantity < s.qty
  ) INTO v_has_insufficient_stock;

  IF v_has_insufficient_stock THEN
    RAISE EXCEPTION 'Estoque insuficiente para um ou mais produtos do pedido';
  END IF;

  -- 9. Insert order (trigger generates order_number automatically)
  INSERT INTO orders (
    store_id, customer_type, delivery_option,
    customer_name, customer_phone, customer_document,
    delivery_address, delivery_zip_code,
    subtotal, shipping_fee, discount_amount, total_amount, coupon_code
  ) VALUES (
    p_store_id, p_customer_type, p_delivery_option,
    p_customer_name, p_customer_phone, p_customer_document,
    p_delivery_address, p_delivery_zip_code,
    v_calculated_subtotal,
    COALESCE(p_shipping_fee, 0), 
    COALESCE(p_discount_amount, 0), 
    p_total_amount, 
    p_coupon_code
  )
  RETURNING orders.id, orders.order_number INTO v_order_id, v_order_number;

  -- 10. Insert order items with validated prices AND cost_price
  INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, cost_price, total_price)
  SELECT
    v_order_id,
    p.id,
    p.name,
    (item->>'quantity')::int,
    p.current_price,
    p.cost_price,
    p.current_price * (item->>'quantity')::int
  FROM jsonb_array_elements(p_items) AS item
  JOIN products p ON p.id = (item->>'product_id')::uuid;

  -- 11. Update product stock
  UPDATE products p
  SET stock_quantity = p.stock_quantity - s.qty
  FROM (
    SELECT (i->>'product_id')::uuid as product_id, SUM((i->>'quantity')::int) as qty
    FROM jsonb_array_elements(p_items) i
    GROUP BY 1
  ) s
  WHERE p.id = s.product_id AND p.stock_quantity IS NOT NULL;

  -- Return order info
  RETURN QUERY SELECT v_order_id, v_order_number;
END;
$function$;