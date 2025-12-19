-- Fix storage policies to accept both file formats:
-- Format 1: files in root with storeId prefix: {storeId}-{timestamp}.ext
-- Format 2: files in subfolder: {storeId}/{filename}.ext

-- =============================================
-- STORE-LOGOS BUCKET POLICIES
-- =============================================

-- Drop existing policies for store-logos
DROP POLICY IF EXISTS "Store owners can upload own logos" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can update own logos" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can delete own logos" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view store logos" ON storage.objects;

-- Public read access for store logos
CREATE POLICY "Anyone can view store logos"
ON storage.objects FOR SELECT
USING (bucket_id = 'store-logos');

-- Store owners can upload their own logos
CREATE POLICY "Store owners can upload own logos"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'store-logos' AND
  auth.uid() IS NOT NULL AND
  (
    -- Format 1: file in root with storeId prefix (e.g., "abc123-timestamp.png")
    split_part(name, '-', 1) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR
    -- Format 2: file in subfolder (e.g., "abc123/filename.png")
    (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

-- Store owners can update their own logos
CREATE POLICY "Store owners can update own logos"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'store-logos' AND
  auth.uid() IS NOT NULL AND
  (
    split_part(name, '-', 1) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR
    (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

-- Store owners can delete their own logos
CREATE POLICY "Store owners can delete own logos"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'store-logos' AND
  auth.uid() IS NOT NULL AND
  (
    split_part(name, '-', 1) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR
    (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

-- =============================================
-- STORE-BANNERS BUCKET POLICIES
-- =============================================

-- Drop existing policies for store-banners
DROP POLICY IF EXISTS "Store owners can upload own banners" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can update own banners" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can delete own banners" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view store banners" ON storage.objects;

-- Public read access for store banners
CREATE POLICY "Anyone can view store banners"
ON storage.objects FOR SELECT
USING (bucket_id = 'store-banners');

-- Store owners can upload their own banners
CREATE POLICY "Store owners can upload own banners"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'store-banners' AND
  auth.uid() IS NOT NULL AND
  (
    split_part(name, '-', 1) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR
    (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

-- Store owners can update their own banners
CREATE POLICY "Store owners can update own banners"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'store-banners' AND
  auth.uid() IS NOT NULL AND
  (
    split_part(name, '-', 1) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR
    (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

-- Store owners can delete their own banners
CREATE POLICY "Store owners can delete own banners"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'store-banners' AND
  auth.uid() IS NOT NULL AND
  (
    split_part(name, '-', 1) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR
    (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

-- =============================================
-- PRODUCT-IMAGES BUCKET POLICIES
-- =============================================

-- Drop existing policies for product-images
DROP POLICY IF EXISTS "Store owners can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can delete product images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view product images" ON storage.objects;

-- Public read access for product images
CREATE POLICY "Anyone can view product images"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');

-- Store owners can upload product images
CREATE POLICY "Store owners can upload product images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'product-images' AND
  auth.uid() IS NOT NULL AND
  (
    split_part(name, '-', 1) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR
    (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

-- Store owners can update product images
CREATE POLICY "Store owners can update product images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'product-images' AND
  auth.uid() IS NOT NULL AND
  (
    split_part(name, '-', 1) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR
    (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

-- Store owners can delete product images
CREATE POLICY "Store owners can delete product images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'product-images' AND
  auth.uid() IS NOT NULL AND
  (
    split_part(name, '-', 1) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR
    (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);