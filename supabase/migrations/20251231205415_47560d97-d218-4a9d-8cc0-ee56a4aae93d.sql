-- Recriar VIEW marketplace_listings_public para usar APENAS marketplace_business_profiles (nova arquitetura)
-- Remove a parte antiga que buscava de stores + marketplace_store_profiles

CREATE OR REPLACE VIEW public.marketplace_listings_public AS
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
  CASE 
    WHEN mbp.store_id IS NOT NULL THEN 'store'::text 
    ELSE 'business'::text 
  END as listing_type,
  mbp.is_published,
  mbp.banner_url,
  mbp.whatsapp,
  mbp.store_id
FROM marketplace_business_profiles mbp
WHERE mbp.is_published = true;