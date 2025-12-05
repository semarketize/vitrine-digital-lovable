-- Remove policy that exposes all customer addresses to store owners
-- Store owners already have delivery address in the orders table (delivery_address, delivery_zip_code)
DROP POLICY IF EXISTS "Store owners can view customer addresses from orders" ON public.customer_addresses;