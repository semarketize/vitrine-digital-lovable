-- Standardize search_path for all database functions to include 'extensions'
-- This prevents future issues with extensions like unaccent

-- 1. set_order_number
CREATE OR REPLACE FUNCTION public.set_order_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
BEGIN
  IF NEW.order_number IS NULL THEN
    NEW.order_number := generate_order_number();
  END IF;
  RETURN NEW;
END;
$function$;

-- 2. has_role
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$function$;

-- 3. get_subcategory_ids
CREATE OR REPLACE FUNCTION public.get_subcategory_ids(category_id uuid)
RETURNS TABLE(id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
BEGIN
  RETURN QUERY
  WITH RECURSIVE subcategories AS (
    SELECT pc.id
    FROM product_categories pc
    WHERE pc.id = category_id
    
    UNION ALL
    
    SELECT pc.id
    FROM product_categories pc
    INNER JOIN subcategories s ON pc.parent_category_id = s.id
  )
  SELECT subcategories.id FROM subcategories;
END;
$function$;

-- 4. update_updated_at_column
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;

-- 5. generate_order_number
CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
BEGIN
  RETURN 'ORD-' || 
         TO_CHAR(NOW(), 'YYYYMMDD-HH24MISS') || '-' || 
         LPAD(FLOOR(RANDOM() * 100000000)::TEXT, 8, '0');
END;
$function$;

-- 6. restore_order_stock
CREATE OR REPLACE FUNCTION public.restore_order_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status != 'cancelled' THEN
    UPDATE products p
    SET stock_quantity = p.stock_quantity + oi.quantity
    FROM order_items oi
    WHERE oi.order_id = NEW.id
      AND oi.product_id = p.id
      AND p.stock_quantity IS NOT NULL;
  END IF;
  RETURN NEW;
END;
$function$;

-- 7. ensure_single_default_address
CREATE OR REPLACE FUNCTION public.ensure_single_default_address()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
BEGIN
  IF NEW.is_default = true THEN
    UPDATE customer_addresses
    SET is_default = false
    WHERE customer_id = NEW.customer_id
    AND id != NEW.id
    AND is_default = true;
  END IF;
  RETURN NEW;
END;
$function$;

-- 8. update_product_search_vector
CREATE OR REPLACE FUNCTION public.update_product_search_vector()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'extensions'
AS $function$
BEGIN
  NEW.search_vector := 
    setweight(to_tsvector('portuguese', coalesce(NEW.name, '')), 'A') ||
    setweight(to_tsvector('portuguese', coalesce(NEW.description, '')), 'B');
  RETURN NEW;
END;
$function$;

-- 9. increment_coupon_usage
CREATE OR REPLACE FUNCTION public.increment_coupon_usage()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
BEGIN
  IF NEW.coupon_code IS NOT NULL THEN
    UPDATE discount_coupons
    SET usage_count = usage_count + 1
    WHERE code = NEW.coupon_code
      AND store_id = NEW.store_id
      AND is_active = true;
  END IF;
  RETURN NEW;
END;
$function$;

-- 10. get_marketplace_subcategory_ids
CREATE OR REPLACE FUNCTION public.get_marketplace_subcategory_ids(category_id uuid)
RETURNS TABLE(id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
BEGIN
  RETURN QUERY
  WITH RECURSIVE subcategories AS (
    SELECT mc.id
    FROM marketplace_categories mc
    WHERE mc.id = category_id
    
    UNION ALL
    
    SELECT mc.id
    FROM marketplace_categories mc
    INNER JOIN subcategories s ON mc.parent_category_id = s.id
  )
  SELECT subcategories.id FROM subcategories;
END;
$function$;

-- 11. sync_category_stores_count
CREATE OR REPLACE FUNCTION public.sync_category_stores_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
BEGIN
  IF NEW.business_segment IS NOT NULL THEN
    UPDATE marketplace_categories
    SET stores_count = (
      SELECT COUNT(*) FROM stores 
      WHERE business_segment = NEW.business_segment 
      AND (is_blocked = false OR is_blocked IS NULL)
    )
    WHERE name = NEW.business_segment;
  END IF;
  
  IF TG_OP = 'UPDATE' AND OLD.business_segment IS DISTINCT FROM NEW.business_segment THEN
    IF OLD.business_segment IS NOT NULL THEN
      UPDATE marketplace_categories
      SET stores_count = (
        SELECT COUNT(*) FROM stores 
        WHERE business_segment = OLD.business_segment 
        AND (is_blocked = false OR is_blocked IS NULL)
      )
      WHERE name = OLD.business_segment;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- 12. handle_new_customer
CREATE OR REPLACE FUNCTION public.handle_new_customer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
BEGIN
  INSERT INTO user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$function$;

-- 13. create_order (large function - keeping full logic)
CREATE OR REPLACE FUNCTION public.create_order(p_store_id uuid, p_customer_type customer_type, p_delivery_option delivery_option, p_customer_name text, p_customer_phone text, p_customer_document text, p_delivery_address text, p_delivery_zip_code text, p_subtotal numeric, p_shipping_fee numeric, p_discount_amount numeric, p_coupon_code text, p_total_amount numeric, p_items jsonb)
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
BEGIN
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