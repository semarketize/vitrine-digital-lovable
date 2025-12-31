-- Create unified view for marketplace listings (both PRO stores and basic businesses)
CREATE OR REPLACE VIEW public.marketplace_listings_public AS
-- PRO stores (stores with marketplace_store_profiles)
SELECT 
  s.id,
  s.slug,
  s.name,
  s.description,
  s.logo_url,
  s.business_segment,
  s.city,
  s.state,
  s.created_at,
  s.store_rating_average,
  s.store_rating_count,
  'store'::text as listing_type,
  msp.is_published,
  msp.banner_url
FROM stores s
INNER JOIN marketplace_store_profiles msp ON msp.store_id = s.id
WHERE s.is_blocked = false AND msp.is_published = true

UNION ALL

-- Basic businesses (marketplace_business_profiles without store)
SELECT 
  mbp.id,
  mbp.slug,
  mbp.name,
  mbp.description,
  mbp.logo_url,
  mbp.business_segment,
  mbp.city,
  mbp.state,
  mbp.created_at,
  mbp.rating_average as store_rating_average,
  mbp.rating_count as store_rating_count,
  'business'::text as listing_type,
  mbp.is_published,
  mbp.banner_url
FROM marketplace_business_profiles mbp
WHERE mbp.is_published = true AND mbp.store_id IS NULL;