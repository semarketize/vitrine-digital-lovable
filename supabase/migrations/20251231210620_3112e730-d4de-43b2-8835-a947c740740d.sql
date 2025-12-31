-- Add show_on_marketplace column to discount_coupons
ALTER TABLE discount_coupons 
ADD COLUMN IF NOT EXISTS show_on_marketplace boolean DEFAULT true;

-- Drop and recreate marketplace_synced_coupons view with show_on_marketplace filter
DROP VIEW IF EXISTS marketplace_synced_coupons;

CREATE VIEW marketplace_synced_coupons WITH (security_invoker = true) AS
-- Coupons from storefront (synced) - only those with show_on_marketplace = true
SELECT 
  mc.id,
  mc.profile_id,
  mc.coupon_id,
  COALESCE(dc.code, mc.code) as code,
  COALESCE(dc.description, mc.description) as description,
  COALESCE(dc.discount_type::text, mc.discount_type) as discount_type,
  COALESCE(dc.discount_value, mc.discount_value) as discount_value,
  COALESCE(dc.min_purchase_amount, mc.min_order_value) as min_order_value,
  COALESCE(dc.usage_limit, mc.max_uses) as max_uses,
  COALESCE(dc.usage_count, mc.used_count) as used_count,
  COALESCE(dc.valid_from, mc.start_date) as start_date,
  COALESCE(dc.valid_until, mc.end_date) as end_date,
  COALESCE(dc.is_active, mc.is_active) as is_active,
  mc.created_at,
  true as is_synced
FROM marketplace_coupons mc
INNER JOIN discount_coupons dc ON dc.id = mc.coupon_id
WHERE dc.is_active = true 
  AND dc.show_on_marketplace = true

UNION ALL

-- Coupons exclusive to marketplace (not synced)
SELECT 
  mc.id,
  mc.profile_id,
  mc.coupon_id,
  mc.code,
  mc.description,
  mc.discount_type,
  mc.discount_value,
  mc.min_order_value,
  mc.max_uses,
  mc.used_count,
  mc.start_date,
  mc.end_date,
  mc.is_active,
  mc.created_at,
  false as is_synced
FROM marketplace_coupons mc
WHERE mc.coupon_id IS NULL;

-- Drop and recreate marketplace_synced_items view with show_on_marketplace filter
DROP VIEW IF EXISTS marketplace_synced_items;

CREATE VIEW marketplace_synced_items WITH (security_invoker = true) AS
-- Products from storefront with discount (synced) - only those with show_on_marketplace = true
SELECT 
  mi.id,
  mi.profile_id,
  mi.product_id,
  COALESCE(p.name, mi.name) as name,
  COALESCE(p.description, mi.description) as description,
  mi.item_type,
  mi.category,
  COALESCE(p.current_price, mi.current_price) as current_price,
  COALESCE(p.original_price, mi.original_price) as original_price,
  COALESCE(p.discount_active, mi.is_promotion) as is_promotion,
  mi.promotion_start_date,
  mi.promotion_end_date,
  mi.images,
  COALESCE(p.is_active, mi.is_active) as is_active,
  mi.is_featured,
  mi.order_position,
  mi.created_at,
  mi.updated_at,
  mi.tags,
  true as is_synced
FROM marketplace_items mi
INNER JOIN products p ON p.id = mi.product_id
WHERE p.discount_active = true 
  AND p.is_active = true
  AND p.show_on_marketplace = true

UNION ALL

-- Items exclusive to marketplace (not synced)
SELECT 
  mi.id,
  mi.profile_id,
  mi.product_id,
  mi.name,
  mi.description,
  mi.item_type,
  mi.category,
  mi.current_price,
  mi.original_price,
  mi.is_promotion,
  mi.promotion_start_date,
  mi.promotion_end_date,
  mi.images,
  mi.is_active,
  mi.is_featured,
  mi.order_position,
  mi.created_at,
  mi.updated_at,
  mi.tags,
  false as is_synced
FROM marketplace_items mi
WHERE mi.product_id IS NULL;