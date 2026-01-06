-- Drop and recreate stores_public view with correct logic
-- Fix: Use AND instead of OR for is_marketplace_visible and is_blocked
DROP VIEW IF EXISTS stores_public;

CREATE VIEW stores_public AS
SELECT 
  id, name, slug, logo_url, description, primary_color, secondary_color,
  city, state, business_segment, pickup_enabled, enable_gender_filter,
  minimum_order_enabled, minimum_order_value, free_shipping_threshold,
  default_shipping_fee, business_hours, is_blocked, is_marketplace_visible,
  created_at, updated_at, store_rating_average, store_rating_count,
  show_footer, payment_methods, show_recently_viewed, youtube_url,
  whatsapp, phone, contact_email, cnpj, google_tag_manager_id, facebook_pixel_id
FROM stores
WHERE is_marketplace_visible = true 
  AND (is_blocked = false OR is_blocked IS NULL);