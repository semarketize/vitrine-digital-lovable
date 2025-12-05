-- Add policy for customers to view their own orders
CREATE POLICY "Customers can view own orders" 
ON public.orders 
FOR SELECT 
USING (auth.uid() = customer_id);