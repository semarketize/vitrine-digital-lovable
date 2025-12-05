-- Remove overly permissive INSERT policy from order_items
-- All order items are created through the create_order RPC function which handles authorization
DROP POLICY IF EXISTS "Anyone can create order items" ON public.order_items;