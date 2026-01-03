-- Update create_order and reserve_stock functions to handle null/invalid variant_id
-- This prevents the "invalid input syntax for type uuid" error when using new variant model

-- Drop and recreate create_order function with safe variant_id handling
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
  p_items jsonb, 
  p_session_id text DEFAULT NULL::text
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
  -- =====================================================
  -- SECURITY: Authentication check
  -- =====================================================
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Autenticação necessária para criar pedidos';
  END IF;

  -- =====================================================
  -- SECURITY: JSONB Schema Validation
  -- =====================================================
  
  IF p_items IS NULL OR jsonb_typeof(p_items) != 'array' THEN
    RAISE EXCEPTION 'Items deve ser um array válido';
  END IF;
  
  IF jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Pedido deve conter pelo menos um item';
  END IF;
  
  IF jsonb_array_length(p_items) > 100 THEN
    RAISE EXCEPTION 'Número máximo de itens por pedido excedido (100)';
  END IF;
  
  IF EXISTS(
    SELECT 1 FROM jsonb_array_elements(p_items) AS item
    WHERE NOT (
      item ? 'product_id' 
      AND item ? 'quantity' 
      AND item ? 'unit_price'
      AND jsonb_typeof(item->'quantity') = 'number'
      AND jsonb_typeof(item->'unit_price') = 'number'
    )
  ) THEN
    RAISE EXCEPTION 'Estrutura de item inválida: campos obrigatórios ausentes ou tipos incorretos';
  END IF;
  
  IF EXISTS(
    SELECT 1 FROM jsonb_array_elements(p_items) AS item
    WHERE (item->>'quantity')::numeric <= 0 
       OR (item->>'quantity')::numeric > 9999
       OR (item->>'quantity')::numeric != FLOOR((item->>'quantity')::numeric)
  ) THEN
    RAISE EXCEPTION 'Quantidade inválida: deve ser um número inteiro entre 1 e 9999';
  END IF;
  
  IF EXISTS(
    SELECT 1 FROM jsonb_array_elements(p_items) AS item
    WHERE (item->>'unit_price')::numeric < 0
  ) THEN
    RAISE EXCEPTION 'Preço unitário inválido: não pode ser negativo';
  END IF;

  -- =====================================================
  -- Get customer_id from authenticated user
  -- =====================================================
  SELECT id INTO v_customer_id FROM customers WHERE id = auth.uid();

  -- =====================================================
  -- Store validation
  -- =====================================================
  SELECT EXISTS(
    SELECT 1 FROM stores WHERE stores.id = p_store_id
  ) INTO v_store_exists;
  
  IF NOT v_store_exists THEN
    RAISE EXCEPTION 'Loja inválida';
  END IF;

  -- =====================================================
  -- Input length validation
  -- =====================================================
  IF length(p_customer_name) > 100 OR 
     length(p_customer_phone) > 20 OR
     length(p_customer_document) > 20 OR
     (p_delivery_address IS NOT NULL AND length(p_delivery_address) > 500) THEN
    RAISE EXCEPTION 'Dados do cliente excedem o tamanho permitido';
  END IF;

  -- Clean up expired stock reservations
  UPDATE stock_reservations
  SET status = 'expired'
  WHERE status = 'active' AND expires_at < now();

  -- =====================================================
  -- SECURITY: Price validation including variant adjustments
  -- FIXED: Safely handle null/invalid variant_id values
  -- =====================================================
  SELECT NOT EXISTS(
    SELECT 1
    FROM jsonb_array_elements(p_items) AS item
    LEFT JOIN products p ON p.id = (item->>'product_id')::uuid
    LEFT JOIN product_variants v ON 
      (item->>'variant_id') IS NOT NULL 
      AND (item->>'variant_id') != ''
      AND (item->>'variant_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND v.id = (item->>'variant_id')::uuid
    WHERE (
      COALESCE(p.current_price, 0) + COALESCE(v.price_adjustment, 0) != (item->>'unit_price')::numeric
      OR p.is_active = false
      OR p.store_id != p_store_id
      OR (
        (item->>'variant_id') IS NOT NULL 
        AND (item->>'variant_id') != ''
        AND (item->>'variant_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        AND (
          v.id IS NULL 
          OR v.is_active = false 
          OR v.product_id != p.id
        )
      )
    )
  ) INTO v_price_valid;
  
  IF NOT v_price_valid THEN
    RAISE EXCEPTION 'Validação de preços falhou. Por favor, atualize a página e tente novamente.';
  END IF;

  -- Calculate subtotal including variant price adjustments
  SELECT SUM(
    (COALESCE(p.current_price, 0) + COALESCE(v.price_adjustment, 0)) * (item->>'quantity')::int
  )
  INTO v_calculated_subtotal
  FROM jsonb_array_elements(p_items) AS item
  LEFT JOIN products p ON p.id = (item->>'product_id')::uuid
  LEFT JOIN product_variants v ON 
    (item->>'variant_id') IS NOT NULL 
    AND (item->>'variant_id') != ''
    AND (item->>'variant_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND v.id = (item->>'variant_id')::uuid;
  
  IF ABS(v_calculated_subtotal - p_subtotal) > 0.01 THEN
    RAISE EXCEPTION 'Subtotal não corresponde aos preços atuais';
  END IF;

  -- =====================================================
  -- Minimum order validation
  -- =====================================================
  SELECT minimum_order_enabled, minimum_order_value 
  INTO v_store_minimum_enabled, v_store_minimum_value
  FROM stores WHERE stores.id = p_store_id;
  
  IF v_store_minimum_enabled AND v_store_minimum_value IS NOT NULL THEN
    IF v_calculated_subtotal < v_store_minimum_value THEN
      RAISE EXCEPTION 'Valor mínimo de compra não atingido. Mínimo: R$ %', v_store_minimum_value;
    END IF;
  END IF;

  -- =====================================================
  -- Coupon validation
  -- =====================================================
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

  -- =====================================================
  -- Stock validation with reservation handling
  -- FIXED: Safely handle null/invalid variant_id
  -- =====================================================
  SELECT EXISTS (
    SELECT 1
    FROM (
      SELECT 
        (i->>'product_id')::uuid as product_id, 
        CASE 
          WHEN (i->>'variant_id') IS NOT NULL 
            AND (i->>'variant_id') != ''
            AND (i->>'variant_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          THEN (i->>'variant_id')::uuid 
          ELSE NULL 
        END as variant_id,
        SUM((i->>'quantity')::int) as qty
      FROM jsonb_array_elements(p_items) i
      GROUP BY 1, 2
    ) s
    LEFT JOIN products p ON s.product_id = p.id
    LEFT JOIN product_variants v ON s.variant_id = v.id
    LEFT JOIN LATERAL (
      SELECT COALESCE(SUM(sr.quantity), 0) as reserved_qty
      FROM stock_reservations sr
      WHERE sr.status = 'active'
        AND (
          (s.variant_id IS NOT NULL AND sr.variant_id = s.variant_id)
          OR (s.variant_id IS NULL AND sr.product_id = s.product_id AND sr.variant_id IS NULL)
        )
        AND (p_session_id IS NULL OR sr.session_id != p_session_id)
    ) reservations ON true
    WHERE 
      (s.variant_id IS NULL AND p.stock_quantity IS NOT NULL AND (p.stock_quantity - reservations.reserved_qty) < s.qty)
      OR (s.variant_id IS NOT NULL AND v.stock_quantity IS NOT NULL AND (v.stock_quantity - reservations.reserved_qty) < s.qty)
  ) INTO v_has_insufficient_stock;

  IF v_has_insufficient_stock THEN
    RAISE EXCEPTION 'Estoque insuficiente para um ou mais produtos do pedido';
  END IF;

  -- =====================================================
  -- Create order
  -- =====================================================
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

  -- Insert order items with variant information (safely handling null variant_id)
  INSERT INTO order_items (order_id, product_id, variant_id, product_name, variant_name, variant_sku, quantity, unit_price, cost_price, total_price)
  SELECT
    v_order_id,
    p.id,
    v.id,
    p.name,
    v.variant_name,
    v.sku,
    (item->>'quantity')::int,
    COALESCE(p.current_price, 0) + COALESCE(v.price_adjustment, 0),
    p.cost_price,
    (COALESCE(p.current_price, 0) + COALESCE(v.price_adjustment, 0)) * (item->>'quantity')::int
  FROM jsonb_array_elements(p_items) AS item
  LEFT JOIN products p ON p.id = (item->>'product_id')::uuid
  LEFT JOIN product_variants v ON 
    (item->>'variant_id') IS NOT NULL 
    AND (item->>'variant_id') != ''
    AND (item->>'variant_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND v.id = (item->>'variant_id')::uuid;

  -- Update product stock (only for items without variants or with invalid variant IDs)
  UPDATE products p
  SET stock_quantity = p.stock_quantity - s.qty
  FROM (
    SELECT (i->>'product_id')::uuid as product_id, SUM((i->>'quantity')::int) as qty
    FROM jsonb_array_elements(p_items) i
    WHERE (i->>'variant_id') IS NULL 
       OR (i->>'variant_id') = ''
       OR NOT ((i->>'variant_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
    GROUP BY 1
  ) s
  WHERE p.id = s.product_id AND p.stock_quantity IS NOT NULL;

  -- Update variant stock (only for valid variant UUIDs)
  UPDATE product_variants pv
  SET stock_quantity = pv.stock_quantity - s.qty
  FROM (
    SELECT (i->>'variant_id')::uuid as variant_id, SUM((i->>'quantity')::int) as qty
    FROM jsonb_array_elements(p_items) i
    WHERE (i->>'variant_id') IS NOT NULL 
      AND (i->>'variant_id') != ''
      AND (i->>'variant_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    GROUP BY 1
  ) s
  WHERE pv.id = s.variant_id AND pv.stock_quantity IS NOT NULL;

  -- Mark stock reservations as completed
  IF p_session_id IS NOT NULL THEN
    UPDATE stock_reservations
    SET status = 'completed'
    WHERE session_id = p_session_id 
      AND store_id = p_store_id
      AND status = 'active';
  END IF;

  RETURN QUERY SELECT v_order_id AS order_id, v_order_number AS order_number;
END;
$function$;

-- Update reserve_stock function to safely handle null/invalid variant_id
CREATE OR REPLACE FUNCTION public.reserve_stock(
  p_session_id text, 
  p_store_id uuid, 
  p_items jsonb, 
  p_reservation_minutes integer DEFAULT 15
)
RETURNS TABLE(success boolean, reservation_id uuid, message text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_item JSONB;
  v_product_id UUID;
  v_variant_id UUID;
  v_quantity INTEGER;
  v_available INTEGER;
  v_reserved INTEGER;
  v_reservation_id UUID;
  v_expires_at TIMESTAMP WITH TIME ZONE;
  v_raw_variant_id TEXT;
BEGIN
  -- Limpar reservas expiradas primeiro
  UPDATE stock_reservations
  SET status = 'expired'
  WHERE status = 'active' AND expires_at < now();

  -- Liberar reservas anteriores da mesma sessão para esta loja
  UPDATE stock_reservations
  SET status = 'released'
  WHERE session_id = p_session_id 
    AND store_id = p_store_id 
    AND status = 'active';

  v_expires_at := now() + (p_reservation_minutes || ' minutes')::INTERVAL;

  -- Verificar disponibilidade de cada item
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::UUID;
    v_quantity := (v_item->>'quantity')::INTEGER;
    
    -- Safely parse variant_id - only if it's a valid UUID
    v_raw_variant_id := v_item->>'variant_id';
    IF v_raw_variant_id IS NOT NULL 
       AND v_raw_variant_id != '' 
       AND v_raw_variant_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' 
    THEN
      v_variant_id := v_raw_variant_id::UUID;
    ELSE
      v_variant_id := NULL;
    END IF;

    -- Calcular estoque disponível (estoque atual - reservas ativas)
    IF v_variant_id IS NOT NULL THEN
      SELECT COALESCE(pv.stock_quantity, 999999)
      INTO v_available
      FROM product_variants pv
      WHERE pv.id = v_variant_id;
      
      SELECT COALESCE(SUM(sr.quantity), 0)
      INTO v_reserved
      FROM stock_reservations sr
      WHERE sr.variant_id = v_variant_id 
        AND sr.status = 'active'
        AND sr.session_id != p_session_id;
    ELSE
      SELECT COALESCE(p.stock_quantity, 999999)
      INTO v_available
      FROM products p
      WHERE p.id = v_product_id;
      
      SELECT COALESCE(SUM(sr.quantity), 0)
      INTO v_reserved
      FROM stock_reservations sr
      WHERE sr.product_id = v_product_id 
        AND sr.variant_id IS NULL
        AND sr.status = 'active'
        AND sr.session_id != p_session_id;
    END IF;

    -- Verificar se há estoque suficiente
    IF (v_available - v_reserved) < v_quantity THEN
      RETURN QUERY SELECT 
        false::BOOLEAN, 
        NULL::UUID, 
        ('Estoque insuficiente para o produto. Disponível: ' || (v_available - v_reserved))::TEXT;
      RETURN;
    END IF;

    -- Criar reserva
    INSERT INTO stock_reservations (
      session_id, store_id, product_id, variant_id, quantity, expires_at
    ) VALUES (
      p_session_id, p_store_id, v_product_id, v_variant_id, v_quantity, v_expires_at
    )
    RETURNING id INTO v_reservation_id;
  END LOOP;

  RETURN QUERY SELECT true::BOOLEAN, v_reservation_id, 'Estoque reservado com sucesso'::TEXT;
END;
$function$;