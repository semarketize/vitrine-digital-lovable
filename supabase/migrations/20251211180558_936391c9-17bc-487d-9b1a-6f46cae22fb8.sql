-- Fix: Security Definer View issue by recreating with SECURITY INVOKER
DROP VIEW IF EXISTS public.stores_public;

-- Create the view with SECURITY INVOKER (default, but explicit is better)
CREATE VIEW public.stores_public 
WITH (security_invoker = true)
AS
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

-- We also need a policy for anon users to access the stores table (which the view queries)
-- But only through the limited view - so we add a policy for anon users to SELECT from stores
CREATE POLICY "Anon users can view non-blocked stores for marketplace"
ON public.stores
FOR SELECT
TO anon
USING (is_blocked = false OR is_blocked IS NULL);