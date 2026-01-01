-- Fix Security Definer View issue by adding security_invoker=true to views
-- This ensures RLS policies of the querying user are applied, not the view creator

-- Recreate marketplace_synced_items with security_invoker
DROP VIEW IF EXISTS public.marketplace_synced_items;
CREATE VIEW public.marketplace_synced_items
WITH (security_invoker = true)
AS
SELECT p.id,
    mbp.id AS profile_id,
    p.id AS product_id,
    p.name,
    p.description,
    'product'::text AS item_type,
    NULL::text AS category,
    p.current_price,
    p.original_price,
    p.discount_active AS is_promotion,
    NULL::timestamp with time zone AS promotion_start_date,
    NULL::timestamp with time zone AS promotion_end_date,
    ( SELECT jsonb_agg(jsonb_build_object('url', pi.image_url) ORDER BY pi.order_position) AS jsonb_agg
           FROM product_images pi
          WHERE pi.product_id = p.id) AS images,
    p.is_active,
    p.is_featured,
    0 AS order_position,
    p.created_at,
    p.updated_at,
    NULL::text[] AS tags,
    true AS is_synced
   FROM products p
     JOIN marketplace_business_profiles mbp ON mbp.store_id = p.store_id
  WHERE p.discount_active = true AND p.is_active = true AND p.show_on_marketplace = true
UNION ALL
 SELECT mi.id,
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
    false AS is_synced
   FROM marketplace_items mi
  WHERE mi.product_id IS NULL;

-- Recreate marketplace_synced_coupons with security_invoker
DROP VIEW IF EXISTS public.marketplace_synced_coupons;
CREATE VIEW public.marketplace_synced_coupons
WITH (security_invoker = true)
AS
SELECT dc.id,
    mbp.id AS profile_id,
    dc.id AS coupon_id,
    dc.code,
    dc.description,
    dc.discount_type::text AS discount_type,
    dc.discount_value,
    dc.min_purchase_amount AS min_order_value,
    dc.usage_limit AS max_uses,
    dc.usage_count AS used_count,
    dc.valid_from AS start_date,
    dc.valid_until AS end_date,
    dc.is_active,
    dc.created_at,
    true AS is_synced
   FROM discount_coupons dc
     JOIN stores s ON s.id = dc.store_id
     JOIN marketplace_business_profiles mbp ON mbp.store_id = s.id
  WHERE dc.is_active = true AND dc.show_on_marketplace = true
UNION ALL
 SELECT mc.id,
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
    false AS is_synced
   FROM marketplace_coupons mc
  WHERE mc.coupon_id IS NULL;

-- Recreate marketplace_listings_public with security_invoker
DROP VIEW IF EXISTS public.marketplace_listings_public;
CREATE VIEW public.marketplace_listings_public
WITH (security_invoker = true)
AS
SELECT id,
    slug,
    name,
    description,
    logo_url,
    business_segment,
    city,
    state,
    created_at,
    rating_average AS store_rating_average,
    rating_count AS store_rating_count,
    CASE
        WHEN store_id IS NOT NULL THEN 'store'::text
        ELSE 'business'::text
    END AS listing_type,
    is_published,
    banner_url,
    whatsapp,
    store_id
   FROM marketplace_business_profiles mbp
  WHERE is_published = true;

-- Grant SELECT on views to anon and authenticated roles for public marketplace access
GRANT SELECT ON public.marketplace_synced_items TO anon, authenticated;
GRANT SELECT ON public.marketplace_synced_coupons TO anon, authenticated;
GRANT SELECT ON public.marketplace_listings_public TO anon, authenticated;