-- Drop and recreate stores_public view with proper security settings and correct columns
DROP VIEW IF EXISTS public.stores_public;

CREATE VIEW public.stores_public 
WITH (security_invoker = false) AS
SELECT 
  id, name, slug, logo_url, description,
  primary_color, secondary_color, city, state,
  business_segment, pickup_enabled, enable_gender_filter,
  minimum_order_enabled, minimum_order_value,
  free_shipping_threshold, default_shipping_fee,
  business_hours, is_blocked, is_marketplace_visible,
  created_at, updated_at, store_rating_average, store_rating_count,
  whatsapp, contact_email, street, neighborhood, street_number, zip_code, complement, address,
  phone, latitude, longitude
FROM public.stores
WHERE (is_blocked = false OR is_blocked IS NULL);

-- Grant SELECT permissions to anonymous and authenticated users
GRANT SELECT ON public.stores_public TO anon, authenticated;