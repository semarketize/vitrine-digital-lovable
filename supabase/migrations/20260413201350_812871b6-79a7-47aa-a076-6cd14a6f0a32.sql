
-- Create store_customers table
CREATE TABLE public.store_customers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  customer_document TEXT,
  delivery_address TEXT,
  delivery_zip_code TEXT,
  notes TEXT,
  tags TEXT[] DEFAULT '{}',
  total_orders INTEGER NOT NULL DEFAULT 0,
  total_spent NUMERIC NOT NULL DEFAULT 0,
  last_order_at TIMESTAMP WITH TIME ZONE,
  first_order_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(store_id, customer_phone)
);

CREATE INDEX idx_store_customers_store_id ON public.store_customers(store_id);
CREATE INDEX idx_store_customers_phone ON public.store_customers(customer_phone);

ALTER TABLE public.store_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_customers FORCE ROW LEVEL SECURITY;

CREATE POLICY "Store owners can view their customers"
ON public.store_customers FOR SELECT
TO authenticated
USING (
  store_id IN (SELECT s.id FROM stores s WHERE s.user_id = auth.uid())
  OR public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Store owners can insert their customers"
ON public.store_customers FOR INSERT
TO authenticated
WITH CHECK (
  store_id IN (SELECT s.id FROM stores s WHERE s.user_id = auth.uid())
  OR public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Store owners can update their customers"
ON public.store_customers FOR UPDATE
TO authenticated
USING (
  store_id IN (SELECT s.id FROM stores s WHERE s.user_id = auth.uid())
  OR public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Store owners can delete their customers"
ON public.store_customers FOR DELETE
TO authenticated
USING (
  store_id IN (SELECT s.id FROM stores s WHERE s.user_id = auth.uid())
  OR public.has_role(auth.uid(), 'admin')
);

CREATE TRIGGER update_store_customers_updated_at
BEFORE UPDATE ON public.store_customers
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: upsert store_customer on new order
CREATE OR REPLACE FUNCTION public.upsert_store_customer_on_order()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_phone TEXT;
BEGIN
  v_phone := regexp_replace(COALESCE(NEW.customer_phone, ''), '\D', '', 'g');
  
  IF v_phone = '' OR length(v_phone) < 10 THEN
    RETURN NEW;
  END IF;

  INSERT INTO store_customers (
    store_id, customer_name, customer_phone,
    customer_document, delivery_address, delivery_zip_code,
    total_orders, total_spent, first_order_at, last_order_at
  ) VALUES (
    NEW.store_id,
    COALESCE(NEW.customer_name, ''),
    v_phone,
    NEW.customer_document,
    NEW.delivery_address,
    NEW.delivery_zip_code,
    1,
    COALESCE(NEW.total_amount, 0),
    NEW.created_at,
    NEW.created_at
  )
  ON CONFLICT (store_id, customer_phone) DO UPDATE SET
    customer_name = CASE WHEN EXCLUDED.customer_name != '' THEN EXCLUDED.customer_name ELSE store_customers.customer_name END,
    customer_document = COALESCE(EXCLUDED.customer_document, store_customers.customer_document),
    delivery_address = COALESCE(EXCLUDED.delivery_address, store_customers.delivery_address),
    delivery_zip_code = COALESCE(EXCLUDED.delivery_zip_code, store_customers.delivery_zip_code),
    total_orders = store_customers.total_orders + 1,
    total_spent = store_customers.total_spent + COALESCE(NEW.total_amount, 0),
    last_order_at = GREATEST(store_customers.last_order_at, NEW.created_at),
    updated_at = now();

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_upsert_store_customer_on_order
AFTER INSERT ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.upsert_store_customer_on_order();

-- Backfill existing orders
INSERT INTO store_customers (store_id, customer_name, customer_phone, customer_document, delivery_address, delivery_zip_code, total_orders, total_spent, first_order_at, last_order_at)
SELECT 
  o.store_id,
  MAX(o.customer_name),
  regexp_replace(o.customer_phone, '\D', '', 'g'),
  MAX(o.customer_document),
  (array_agg(o.delivery_address ORDER BY o.created_at DESC))[1],
  (array_agg(o.delivery_zip_code ORDER BY o.created_at DESC))[1],
  COUNT(*)::integer,
  SUM(COALESCE(o.total_amount, 0)),
  MIN(o.created_at),
  MAX(o.created_at)
FROM orders o
WHERE o.customer_phone IS NOT NULL 
  AND regexp_replace(o.customer_phone, '\D', '', 'g') != ''
  AND length(regexp_replace(o.customer_phone, '\D', '', 'g')) >= 10
GROUP BY o.store_id, regexp_replace(o.customer_phone, '\D', '', 'g')
ON CONFLICT (store_id, customer_phone) DO NOTHING;
