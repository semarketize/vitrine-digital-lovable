-- Add mobile_image_url column to banner tables for responsive images

-- 1. marketing_banners table
ALTER TABLE marketing_banners 
ADD COLUMN IF NOT EXISTS mobile_image_url TEXT;

COMMENT ON COLUMN marketing_banners.mobile_image_url IS 'URL da imagem otimizada para dispositivos mobile';

-- 2. store_banners table
ALTER TABLE store_banners 
ADD COLUMN IF NOT EXISTS mobile_image_url TEXT;

COMMENT ON COLUMN store_banners.mobile_image_url IS 'URL da imagem otimizada para dispositivos mobile';

-- 3. promotion_banners table
ALTER TABLE promotion_banners 
ADD COLUMN IF NOT EXISTS mobile_image_url TEXT;

COMMENT ON COLUMN promotion_banners.mobile_image_url IS 'URL da imagem otimizada para dispositivos mobile';

-- 4. marketplace_featured_banners table
ALTER TABLE marketplace_featured_banners 
ADD COLUMN IF NOT EXISTS mobile_image_url TEXT;

COMMENT ON COLUMN marketplace_featured_banners.mobile_image_url IS 'URL da imagem otimizada para dispositivos mobile';