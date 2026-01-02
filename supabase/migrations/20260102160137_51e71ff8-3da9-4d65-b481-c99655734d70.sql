-- Drop and recreate the stores_public view with security_invoker = false for anonymous access
DROP VIEW IF EXISTS public.stores_public;

CREATE VIEW public.stores_public 
WITH (security_invoker = false)
AS
SELECT 
  id, name, slug, logo_url, description,
  primary_color, secondary_color, city, state,
  business_segment, pickup_enabled, enable_gender_filter,
  minimum_order_enabled, minimum_order_value,
  free_shipping_threshold, default_shipping_fee,
  business_hours, is_blocked, is_marketplace_visible,
  created_at, updated_at, store_rating_average, store_rating_count
FROM public.stores
WHERE (is_blocked = false OR is_blocked IS NULL);

-- Grant SELECT to both anonymous and authenticated users
GRANT SELECT ON public.stores_public TO anon, authenticated;

-- Also grant SELECT on store_slug_history for anonymous users
GRANT SELECT ON public.store_slug_history TO anon, authenticated;