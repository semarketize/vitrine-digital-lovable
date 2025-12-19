-- Remover políticas antigas de storage
DROP POLICY IF EXISTS "Store owners can upload own logos" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can upload own banners" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can upload own product images" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can update own logos" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can update own banners" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can update own product images" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can delete own logos" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can delete own banners" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can delete own product images" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can delete product images" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can update their logos" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can update their banners" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can delete their logos" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can delete their banners" ON storage.objects;

-- STORE LOGOS - usando LEFT(name, 36) para extrair UUID corretamente
CREATE POLICY "Store owners can upload own logos"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'store-logos' AND
  auth.uid() IS NOT NULL AND
  (
    LEFT(name, 36) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

CREATE POLICY "Store owners can update own logos"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'store-logos' AND
  auth.uid() IS NOT NULL AND
  (
    LEFT(name, 36) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

CREATE POLICY "Store owners can delete own logos"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'store-logos' AND
  auth.uid() IS NOT NULL AND
  (
    LEFT(name, 36) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

-- STORE BANNERS
CREATE POLICY "Store owners can upload own banners"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'store-banners' AND
  auth.uid() IS NOT NULL AND
  (
    LEFT(name, 36) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

CREATE POLICY "Store owners can update own banners"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'store-banners' AND
  auth.uid() IS NOT NULL AND
  (
    LEFT(name, 36) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

CREATE POLICY "Store owners can delete own banners"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'store-banners' AND
  auth.uid() IS NOT NULL AND
  (
    LEFT(name, 36) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

-- PRODUCT IMAGES
CREATE POLICY "Store owners can upload own product images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'product-images' AND
  auth.uid() IS NOT NULL AND
  (
    LEFT(name, 36) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

CREATE POLICY "Store owners can update own product images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'product-images' AND
  auth.uid() IS NOT NULL AND
  (
    LEFT(name, 36) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);

CREATE POLICY "Store owners can delete own product images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'product-images' AND
  auth.uid() IS NOT NULL AND
  (
    LEFT(name, 36) IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
    OR (storage.foldername(name))[1] IN (SELECT id::text FROM stores WHERE user_id = auth.uid())
  )
);