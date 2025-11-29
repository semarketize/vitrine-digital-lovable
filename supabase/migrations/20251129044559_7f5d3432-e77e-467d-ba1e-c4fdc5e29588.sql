-- Create RLS policies for Super Admins to view all data

-- Admins can view all stores (in addition to their own)
CREATE POLICY "Admins can view all stores" 
ON stores
FOR SELECT 
USING (has_role(auth.uid(), 'admin'));

-- Admins can view all orders
CREATE POLICY "Admins can view all orders" 
ON orders
FOR SELECT 
USING (has_role(auth.uid(), 'admin'));

-- Admins can view all customers
CREATE POLICY "Admins can view all customers" 
ON customers
FOR SELECT 
USING (has_role(auth.uid(), 'admin'));

-- Admins can view all products
CREATE POLICY "Admins can view all products" 
ON products
FOR SELECT 
USING (has_role(auth.uid(), 'admin'));

-- Admins can view all product categories
CREATE POLICY "Admins can view all categories" 
ON product_categories
FOR SELECT 
USING (has_role(auth.uid(), 'admin'));

-- Admins can view all product images
CREATE POLICY "Admins can view all product images" 
ON product_images
FOR SELECT 
USING (has_role(auth.uid(), 'admin'));

-- Admins can view all order items
CREATE POLICY "Admins can view all order items" 
ON order_items
FOR SELECT 
USING (has_role(auth.uid(), 'admin'));

-- Admins can view all discount coupons
CREATE POLICY "Admins can view all coupons" 
ON discount_coupons
FOR SELECT 
USING (has_role(auth.uid(), 'admin'));

-- Admins can view all store banners
CREATE POLICY "Admins can view all banners" 
ON store_banners
FOR SELECT 
USING (has_role(auth.uid(), 'admin'));

-- Admins can view all delivery zones
CREATE POLICY "Admins can view all delivery zones" 
ON delivery_zones
FOR SELECT 
USING (has_role(auth.uid(), 'admin'));

-- Admins can view all city delivery fees
CREATE POLICY "Admins can view all city fees" 
ON city_delivery_fees
FOR SELECT 
USING (has_role(auth.uid(), 'admin'));

-- Admins can view all email logs
CREATE POLICY "Admins can view all email logs" 
ON email_logs
FOR SELECT 
USING (has_role(auth.uid(), 'admin'));

-- Admins can view all store analytics
CREATE POLICY "Admins can view all analytics" 
ON store_analytics
FOR SELECT 
USING (has_role(auth.uid(), 'admin'));