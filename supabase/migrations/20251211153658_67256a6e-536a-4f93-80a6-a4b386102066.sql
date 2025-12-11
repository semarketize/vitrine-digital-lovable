-- 1. REVOKE anonymous access to create_order function (require authentication)
REVOKE EXECUTE ON FUNCTION public.create_order(
  uuid, customer_type, delivery_option, text, text, text, text, text, 
  numeric, numeric, numeric, text, numeric, jsonb
) FROM anon;

-- 2. Update create_order function to link customer_id when user is authenticated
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
RETURNS TABLE(order_id uuid, order_number text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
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
  v_customer_id uuid;
BEGIN
  -- Check if user is authenticated
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Autenticação necessária para criar pedidos';
  END IF;

  -- Get customer_id from authenticated user if they have a customer profile
  SELECT id INTO v_customer_id FROM customers WHERE id = auth.uid();

  SELECT EXISTS(
    SELECT 1 FROM stores WHERE stores.id = p_store_id
  ) INTO v_store_exists;
  
  IF NOT v_store_exists THEN
    RAISE EXCEPTION 'Loja inválida';
  END IF;

  IF length(p_customer_name) > 100 OR 
     length(p_customer_phone) > 20 OR
     length(p_customer_document) > 20 OR
     (p_delivery_address IS NOT NULL AND length(p_delivery_address) > 500) THEN
    RAISE EXCEPTION 'Dados do cliente excedem o tamanho permitido';
  END IF;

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

  SELECT SUM(p.current_price * (item->>'quantity')::int)
  INTO v_calculated_subtotal
  FROM jsonb_array_elements(p_items) AS item
  JOIN products p ON p.id = (item->>'product_id')::uuid;
  
  IF ABS(v_calculated_subtotal - p_subtotal) > 0.01 THEN
    RAISE EXCEPTION 'Subtotal não corresponde aos preços atuais';
  END IF;

  SELECT minimum_order_enabled, minimum_order_value 
  INTO v_store_minimum_enabled, v_store_minimum_value
  FROM stores WHERE stores.id = p_store_id;
  
  IF v_store_minimum_enabled AND v_store_minimum_value IS NOT NULL THEN
    IF v_calculated_subtotal < v_store_minimum_value THEN
      RAISE EXCEPTION 'Valor mínimo de compra não atingido. Mínimo: R$ %', v_store_minimum_value;
    END IF;
  END IF;

  IF p_coupon_code IS NOT NULL THEN
    SELECT usage_count, usage_limit, is_active,
           NOW() BETWEEN valid_from AND COALESCE(valid_until, NOW() + interval '100 years')
    INTO v_coupon_usage_count, v_coupon_usage_limit, v_coupon_active, v_coupon_valid_time
    FROM discount_coupons
    WHERE code = p_coupon_code
      AND store_id = p_store_id
    FOR UPDATE;
    
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Cupom inválido';
    END IF;
    
    IF NOT v_coupon_active OR NOT v_coupon_valid_time THEN
      RAISE EXCEPTION 'Cupom inválido ou expirado';
    END IF;
    
    IF v_coupon_usage_limit IS NOT NULL AND v_coupon_usage_count >= v_coupon_usage_limit THEN
      RAISE EXCEPTION 'Limite de uso do cupom excedido';
    END IF;
    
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
    
    IF ABS(v_valid_discount - p_discount_amount) > 0.01 THEN
      RAISE EXCEPTION 'Valor de desconto inválido';
    END IF;
    
    UPDATE discount_coupons
    SET usage_count = usage_count + 1
    WHERE code = p_coupon_code
      AND store_id = p_store_id;
  END IF;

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

  INSERT INTO orders (
    store_id, customer_type, delivery_option,
    customer_name, customer_phone, customer_document,
    delivery_address, delivery_zip_code,
    subtotal, shipping_fee, discount_amount, total_amount, coupon_code,
    customer_id
  ) VALUES (
    p_store_id, p_customer_type, p_delivery_option,
    p_customer_name, p_customer_phone, p_customer_document,
    p_delivery_address, p_delivery_zip_code,
    v_calculated_subtotal,
    COALESCE(p_shipping_fee, 0), 
    COALESCE(p_discount_amount, 0), 
    p_total_amount, 
    p_coupon_code,
    v_customer_id
  )
  RETURNING orders.id, orders.order_number INTO v_order_id, v_order_number;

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

  UPDATE products p
  SET stock_quantity = p.stock_quantity - s.qty
  FROM (
    SELECT (i->>'product_id')::uuid as product_id, SUM((i->>'quantity')::int) as qty
    FROM jsonb_array_elements(p_items) i
    GROUP BY 1
  ) s
  WHERE p.id = s.product_id AND p.stock_quantity IS NOT NULL;

  RETURN QUERY SELECT v_order_id AS order_id, v_order_number AS order_number;
END;
$function$;

-- 3. Update storage policies for store-logos - require ownership verification
DROP POLICY IF EXISTS "Store owners can upload logos" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can update logos" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can delete logos" ON storage.objects;

CREATE POLICY "Store owners can upload own logos"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'store-logos' AND
  auth.uid() IS NOT NULL AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM stores WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Store owners can update own logos"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'store-logos' AND
  auth.uid() IS NOT NULL AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM stores WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Store owners can delete own logos"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'store-logos' AND
  auth.uid() IS NOT NULL AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM stores WHERE user_id = auth.uid()
  )
);

-- 4. Update storage policies for store-banners
DROP POLICY IF EXISTS "Store owners can upload banners" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can update banners" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can delete banners" ON storage.objects;

CREATE POLICY "Store owners can upload own banners"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'store-banners' AND
  auth.uid() IS NOT NULL AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM stores WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Store owners can update own banners"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'store-banners' AND
  auth.uid() IS NOT NULL AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM stores WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Store owners can delete own banners"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'store-banners' AND
  auth.uid() IS NOT NULL AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM stores WHERE user_id = auth.uid()
  )
);

-- 5. Update storage policies for product-images
DROP POLICY IF EXISTS "Store owners can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can delete product images" ON storage.objects;

CREATE POLICY "Store owners can upload own product images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'product-images' AND
  auth.uid() IS NOT NULL AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM stores WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Store owners can update own product images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'product-images' AND
  auth.uid() IS NOT NULL AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM stores WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Store owners can delete own product images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'product-images' AND
  auth.uid() IS NOT NULL AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM stores WHERE user_id = auth.uid()
  )
);

-- 6. Update orders INSERT policy to validate customer_id
DROP POLICY IF EXISTS "Anyone can create orders" ON orders;

CREATE POLICY "Authenticated users can create orders"
ON orders FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL AND
  (customer_id IS NULL OR customer_id = auth.uid())
);