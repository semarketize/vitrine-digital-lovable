DROP VIEW IF EXISTS marketplace_listings_public;
DROP VIEW IF EXISTS marketplace_synced_coupons;

CREATE OR REPLACE VIEW marketplace_listings_public AS
SELECT id,
    slug,
    name,
    description,
    logo_url,
    business_segment,
    city,
    state,
    neighborhood,
    created_at,
    rating_average AS store_rating_average,
    rating_count AS store_rating_count,
        CASE
            WHEN (store_id IS NOT NULL) THEN 'store'::text
            ELSE 'business'::text
        END AS listing_type,
    is_published,
    banner_url,
    whatsapp,
    store_id
   FROM marketplace_business_profiles mbp
  WHERE (is_published = true);

-- Recreate marketplace_synced_coupons view if it depends on marketplace_listings_public
-- Check if it exists first
CREATE OR REPLACE VIEW marketplace_synced_coupons AS
SELECT 
    mc.id,
    mc.profile_id,
    mc.coupon_id,
    mc.discount_value,
    mc.min_order_value,
    mc.max_uses,
    mc.used_count,
    mc.start_date,
    mc.end_date,
    mc.is_active,
    mc.created_at,
    mc.code,
    mc.description,
    mc.discount_type,
    CASE WHEN mc.coupon_id IS NOT NULL THEN true ELSE false END AS is_synced
FROM marketplace_coupons mc;