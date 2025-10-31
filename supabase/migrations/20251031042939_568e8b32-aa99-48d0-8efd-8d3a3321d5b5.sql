-- Criar função para processar pedidos com segurança
CREATE OR REPLACE FUNCTION public.create_order(
  p_store_id uuid,
  p_customer_type public.orders.customer_type%TYPE,
  p_delivery_option public.orders.delivery_option%TYPE,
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
RETURNS TABLE (id uuid, order_number text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id uuid;
  v_order_number text;
  v_has_insufficient_stock boolean;
BEGIN
  -- Validar estoque antes de processar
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

  -- Inserir pedido (trigger gera order_number automaticamente)
  INSERT INTO orders (
    store_id, customer_type, delivery_option,
    customer_name, customer_phone, customer_document,
    delivery_address, delivery_zip_code,
    subtotal, shipping_fee, discount_amount, total_amount, coupon_code
  ) VALUES (
    p_store_id, p_customer_type, p_delivery_option,
    p_customer_name, p_customer_phone, p_customer_document,
    p_delivery_address, p_delivery_zip_code,
    p_subtotal, COALESCE(p_shipping_fee, 0), COALESCE(p_discount_amount, 0), p_total_amount, p_coupon_code
  )
  RETURNING orders.id, orders.order_number INTO v_order_id, v_order_number;

  -- Inserir itens do pedido
  INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, total_price)
  SELECT
    v_order_id,
    (i->>'product_id')::uuid,
    i->>'product_name',
    (i->>'quantity')::int,
    (i->>'unit_price')::numeric,
    (i->>'total_price')::numeric
  FROM jsonb_array_elements(p_items) i;

  -- Atualizar estoque dos produtos
  UPDATE products p
  SET stock_quantity = p.stock_quantity - s.qty
  FROM (
    SELECT (i->>'product_id')::uuid as product_id, SUM((i->>'quantity')::int) as qty
    FROM jsonb_array_elements(p_items) i
    GROUP BY 1
  ) s
  WHERE p.id = s.product_id AND p.stock_quantity IS NOT NULL;

  -- Retornar apenas id e order_number (evita problemas de RLS)
  RETURN QUERY SELECT v_order_id, v_order_number;
END;
$$;

-- Conceder permissões para usuários anônimos e autenticados
GRANT EXECUTE ON FUNCTION public.create_order(
  uuid, public.orders.customer_type%TYPE, public.orders.delivery_option%TYPE,
  text, text, text, text, text,
  numeric, numeric, numeric, text, numeric, jsonb
) TO anon, authenticated;