-- Drop and recreate stores_public view without sensitive business owner data
-- This fixes the PUBLIC_DATA_EXPOSURE security issue

DROP VIEW IF EXISTS public.stores_public;

-- Recreate view with security_invoker = true and without sensitive fields
CREATE VIEW public.stores_public 
WITH (security_invoker = true) AS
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
  is_marketplace_visible,
  created_at,
  updated_at,
  store_rating_average,
  store_rating_count,
  show_footer,
  payment_methods,
  show_recently_viewed,
  youtube_url
  -- REMOVED sensitive fields: phone, whatsapp, contact_email, cnpj, 
  -- address, street, neighborhood, street_number, zip_code, complement,
  -- latitude, longitude
FROM stores
WHERE (is_blocked = false OR is_blocked IS NULL);

-- Grant access to view (still needed for public marketplace browsing)
GRANT SELECT ON public.stores_public TO anon;
GRANT SELECT ON public.stores_public TO authenticated;