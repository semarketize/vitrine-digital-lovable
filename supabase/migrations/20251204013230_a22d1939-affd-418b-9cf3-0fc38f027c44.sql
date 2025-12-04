-- Add admin_image_url column for admin-specific banner images
ALTER TABLE public.marketing_banners 
ADD COLUMN admin_image_url text;