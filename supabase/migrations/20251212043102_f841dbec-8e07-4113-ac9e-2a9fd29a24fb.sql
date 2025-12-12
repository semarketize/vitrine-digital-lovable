-- Fix security issue: Remove SECURITY DEFINER from view
-- Recreate view without SECURITY DEFINER (default is SECURITY INVOKER)
DROP VIEW IF EXISTS stores_public;
CREATE VIEW stores_public WITH (security_invoker = true) AS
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
  updated_at
FROM stores
WHERE (is_blocked = false OR is_blocked IS NULL)
  AND (is_marketplace_visible = true OR is_marketplace_visible IS NULL);