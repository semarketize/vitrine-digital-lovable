-- 1. Prevenir duplicação de URL de imagem por loja em store_banners
CREATE UNIQUE INDEX IF NOT EXISTS store_banners_unique_image 
ON store_banners (store_id, image_url);

-- 2. Prevenir duplicação de URL de imagem em marketing_banners
CREATE UNIQUE INDEX IF NOT EXISTS marketing_banners_unique_image 
ON marketing_banners (image_url);

-- 3. Prevenir duplicação de URL de imagem em marketplace_featured_banners
CREATE UNIQUE INDEX IF NOT EXISTS marketplace_featured_banners_unique_image 
ON marketplace_featured_banners (image_url);

-- 4. Prevenir duplicação de URL de imagem em promotion_banners
CREATE UNIQUE INDEX IF NOT EXISTS promotion_banners_unique_image_per_store 
ON promotion_banners (store_id, image_url);