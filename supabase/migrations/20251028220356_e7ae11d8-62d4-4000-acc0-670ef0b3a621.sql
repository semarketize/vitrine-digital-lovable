-- Create storage bucket for store logos
INSERT INTO storage.buckets (id, name, public) 
VALUES ('store-logos', 'store-logos', true);

-- Create storage bucket for store banners
INSERT INTO storage.buckets (id, name, public) 
VALUES ('store-banners', 'store-banners', true);

-- RLS policies for store logos
CREATE POLICY "Anyone can view store logos"
ON storage.objects FOR SELECT
USING (bucket_id = 'store-logos');

CREATE POLICY "Store owners can upload logos"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'store-logos' AND
  auth.uid() IS NOT NULL
);

CREATE POLICY "Store owners can update their logos"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'store-logos' AND
  auth.uid() IS NOT NULL
);

CREATE POLICY "Store owners can delete their logos"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'store-logos' AND
  auth.uid() IS NOT NULL
);

-- RLS policies for store banners
CREATE POLICY "Anyone can view store banners"
ON storage.objects FOR SELECT
USING (bucket_id = 'store-banners');

CREATE POLICY "Store owners can upload banners"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'store-banners' AND
  auth.uid() IS NOT NULL
);

CREATE POLICY "Store owners can update their banners"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'store-banners' AND
  auth.uid() IS NOT NULL
);

CREATE POLICY "Store owners can delete their banners"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'store-banners' AND
  auth.uid() IS NOT NULL
);