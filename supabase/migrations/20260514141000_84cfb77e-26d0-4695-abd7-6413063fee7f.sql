-- Fix storefront visibility for stores where is_blocked is NULL
-- Direct storefront links must remain visible unless the store is explicitly blocked.

DROP VIEW IF EXISTS public.stores_public;

CREATE VIEW public.stores_public
WITH (security_invoker = on) AS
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
  address,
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
  youtube_url,
  whatsapp,
  phone,
  contact_email,
  cnpj,
  google_tag_manager_id,
  facebook_pixel_id
FROM public.stores
WHERE COALESCE(is_blocked, false) = false;

GRANT SELECT ON public.stores_public TO anon, authenticated;

DROP POLICY IF EXISTS "Authenticated users can view non-blocked stores" ON public.stores;
CREATE POLICY "Authenticated users can view non-blocked stores"
ON public.stores
FOR SELECT
TO authenticated
USING (COALESCE(is_blocked, false) = false);

DROP POLICY IF EXISTS "Anonymous users can view public stores" ON public.stores;
CREATE POLICY "Anonymous users can view public stores"
ON public.stores
FOR SELECT
TO anon
USING (COALESCE(is_blocked, false) = false);