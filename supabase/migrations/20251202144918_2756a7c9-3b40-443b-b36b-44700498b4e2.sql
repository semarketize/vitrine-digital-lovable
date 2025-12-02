-- Create customer_addresses table for multiple saved addresses
CREATE TABLE public.customer_addresses (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Casa',
  zip_code text NOT NULL,
  street text NOT NULL,
  number text,
  complement text,
  neighborhood text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  is_default boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;

-- Users can view their own addresses
CREATE POLICY "Users can view own addresses"
ON public.customer_addresses FOR SELECT
USING (auth.uid() = customer_id);

-- Users can insert their own addresses
CREATE POLICY "Users can insert own addresses"
ON public.customer_addresses FOR INSERT
WITH CHECK (auth.uid() = customer_id);

-- Users can update their own addresses
CREATE POLICY "Users can update own addresses"
ON public.customer_addresses FOR UPDATE
USING (auth.uid() = customer_id);

-- Users can delete their own addresses
CREATE POLICY "Users can delete own addresses"
ON public.customer_addresses FOR DELETE
USING (auth.uid() = customer_id);

-- Store owners can view customer addresses for orders
CREATE POLICY "Store owners can view customer addresses from orders"
ON public.customer_addresses FOR SELECT
USING (EXISTS (
  SELECT 1 FROM orders o
  JOIN stores s ON s.id = o.store_id
  WHERE o.customer_id = customer_addresses.customer_id
  AND s.user_id = auth.uid()
));

-- Trigger to update updated_at
CREATE TRIGGER update_customer_addresses_updated_at
BEFORE UPDATE ON public.customer_addresses
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to ensure only one default address per customer
CREATE OR REPLACE FUNCTION public.ensure_single_default_address()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

CREATE TRIGGER ensure_single_default_address_trigger
BEFORE INSERT OR UPDATE ON public.customer_addresses
FOR EACH ROW
EXECUTE FUNCTION public.ensure_single_default_address();