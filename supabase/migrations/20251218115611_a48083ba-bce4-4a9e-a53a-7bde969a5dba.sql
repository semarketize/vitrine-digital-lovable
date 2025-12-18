-- Recriar a view stores_public para incluir campos de rating
DROP VIEW IF EXISTS stores_public;

CREATE VIEW stores_public AS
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
  store_rating_count
FROM stores;