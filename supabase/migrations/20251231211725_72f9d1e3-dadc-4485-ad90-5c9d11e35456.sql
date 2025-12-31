-- Drop existing views and recreate with correct logic
DROP VIEW IF EXISTS marketplace_synced_items;
DROP VIEW IF EXISTS marketplace_synced_coupons;

-- Recreate marketplace_synced_items with correct JOIN via store_id
CREATE VIEW marketplace_synced_items AS
-- Produtos da vitrine com promoção ativa E show_on_marketplace = true
SELECT 
  p.id,
  mbp.id as profile_id,
  p.id as product_id,
  p.name,
  p.description,
  'product'::text as item_type,
  NULL::text as category,
  p.current_price,
  p.original_price,
  p.discount_active as is_promotion,
  NULL::timestamp with time zone as promotion_start_date,
  NULL::timestamp with time zone as promotion_end_date,
  (SELECT jsonb_agg(jsonb_build_object('url', pi.image_url) ORDER BY pi.order_position) 
   FROM product_images pi WHERE pi.product_id = p.id) as images,
  p.is_active,
  p.is_featured,
  0 as order_position,
  p.created_at,
  p.updated_at,
  NULL::text[] as tags,
  true as is_synced
FROM products p
INNER JOIN marketplace_business_profiles mbp ON mbp.store_id = p.store_id
WHERE p.discount_active = true 
  AND p.is_active = true 
  AND p.show_on_marketplace = true

UNION ALL

-- Itens exclusivos do marketplace (sem product_id = não sincronizados)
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

-- Recreate marketplace_synced_coupons with correct JOIN via store_id
CREATE VIEW marketplace_synced_coupons AS
-- Cupons da vitrine com show_on_marketplace = true
SELECT 
  dc.id,
  mbp.id as profile_id,
  dc.id as coupon_id,
  dc.code,
  dc.description,
  dc.discount_type::text,
  dc.discount_value,
  dc.min_purchase_amount as min_order_value,
  dc.usage_limit as max_uses,
  dc.usage_count as used_count,
  dc.valid_from as start_date,
  dc.valid_until as end_date,
  dc.is_active,
  dc.created_at,
  true as is_synced
FROM discount_coupons dc
INNER JOIN stores s ON s.id = dc.store_id
INNER JOIN marketplace_business_profiles mbp ON mbp.store_id = s.id
WHERE dc.is_active = true 
  AND dc.show_on_marketplace = true

UNION ALL

-- Cupons exclusivos do marketplace (sem coupon_id = não sincronizados)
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