-- Recriar a view stores_public para incluir dados de contato
CREATE OR REPLACE VIEW stores_public AS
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
  youtube_url,
  -- Colunas de contato (públicas para clientes)
  whatsapp,
  phone,
  contact_email,
  cnpj,
  google_tag_manager_id,
  facebook_pixel_id
FROM stores
WHERE is_marketplace_visible = true OR is_blocked = false;