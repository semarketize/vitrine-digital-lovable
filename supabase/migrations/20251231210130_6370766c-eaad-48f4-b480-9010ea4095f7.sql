-- Fix security definer views by recreating with security_invoker
DROP VIEW IF EXISTS public.marketplace_synced_coupons;
DROP VIEW IF EXISTS public.marketplace_synced_items;

-- Recreate coupons view with security invoker
CREATE VIEW public.marketplace_synced_coupons 
WITH (security_invoker = true) AS
SELECT 
  dc.id,
  mbp.id as profile_id,
  dc.id as coupon_id,
  dc.code,
  dc.discount_type::text as discount_type,
  dc.discount_value,
  dc.description,
  dc.min_purchase_amount as min_order_value,
  dc.usage_limit as max_uses,
  dc.usage_count as used_count,
  dc.valid_from as start_date,
  dc.valid_until as end_date,
  dc.is_active,
  dc.created_at,
  true as is_synced
FROM discount_coupons dc
JOIN stores s ON s.id = dc.store_id
JOIN marketplace_business_profiles mbp ON mbp.store_id = s.id
WHERE dc.is_active = true

UNION ALL

SELECT 
  mc.id,
  mc.profile_id,
  mc.coupon_id,
  mc.code,
  mc.discount_type::text as discount_type,
  mc.discount_value,
  mc.description,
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

-- Recreate items view with security invoker
CREATE VIEW public.marketplace_synced_items 
WITH (security_invoker = true) AS
SELECT 
  p.id,
  mbp.id as profile_id,
  p.id as product_id,
  p.name,
  p.description,
  p.current_price,
  p.original_price,
  true as is_promotion,
  NULL::timestamp with time zone as promotion_start_date,
  NULL::timestamp with time zone as promotion_end_date,
  (SELECT jsonb_agg(jsonb_build_object('url', pi.image_url)) 
   FROM product_images pi WHERE pi.product_id = p.id) as images,
  p.is_active,
  0 as order_position,
  p.created_at,
  p.updated_at,
  false as is_featured,
  'product'::text as item_type,
  NULL::text as category,
  NULL::text[] as tags,
  true as is_synced
FROM products p
JOIN stores s ON s.id = p.store_id
JOIN marketplace_business_profiles mbp ON mbp.store_id = s.id
WHERE p.is_active = true 
  AND p.discount_active = true
  AND p.original_price IS NOT NULL
  AND p.original_price > 0

UNION ALL

SELECT 
  mi.id,
  mi.profile_id,
  mi.product_id,
  mi.name,
  mi.description,
  mi.current_price,
  mi.original_price,
  mi.is_promotion,
  mi.promotion_start_date,
  mi.promotion_end_date,
  mi.images,
  mi.is_active,
  mi.order_position,
  mi.created_at,
  mi.updated_at,
  mi.is_featured,
  mi.item_type,
  mi.category,
  mi.tags,
  false as is_synced
FROM marketplace_items mi
WHERE mi.product_id IS NULL;