-- Fix: Stores table business data exposure
-- Create a public view with only non-sensitive store data
-- Drop existing view if it exists
DROP VIEW IF EXISTS public.stores_public;

-- Create a view with only public-safe fields (no contact details)
CREATE VIEW public.stores_public AS
SELECT 
  id,
  name,
  slug,
  logo_url,
  description,
  primary_color,
  secondary_color,
  city,
  state,
  business_segment,
  pickup_enabled,
  enable_gender_filter,
  minimum_order_enabled,
  minimum_order_value,
  free_shipping_threshold,
  default_shipping_fee,
  business_hours,
  is_blocked,
  created_at,
  updated_at
FROM public.stores
WHERE (is_blocked = false OR is_blocked IS NULL);

-- Grant public access to the view
GRANT SELECT ON public.stores_public TO anon, authenticated;

-- Drop the overly permissive "Public can view stores" policy
DROP POLICY IF EXISTS "Public can view stores" ON public.stores;

-- Create a new restrictive policy: public can only view non-blocked stores but will access via view
-- Direct table access now requires authentication or being the owner/admin
CREATE POLICY "Authenticated users can view non-blocked stores"
ON public.stores
FOR SELECT
TO authenticated
USING (
  (is_blocked = false OR is_blocked IS NULL) 
  OR (auth.uid() = user_id) 
  OR has_role(auth.uid(), 'admin'::app_role)
);

-- Anon users must use the stores_public view - no direct table access
-- Note: The existing "Users can view own store" and "Admins can view all stores" policies remain in place