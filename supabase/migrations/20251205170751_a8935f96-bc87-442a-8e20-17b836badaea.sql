-- Remove public read policy from discount_coupons to prevent coupon code enumeration
-- Coupon validation is handled server-side in the create_order RPC function
DROP POLICY IF EXISTS "Public can view active coupons" ON public.discount_coupons;