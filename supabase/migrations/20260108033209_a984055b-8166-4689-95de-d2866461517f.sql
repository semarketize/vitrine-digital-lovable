-- Add admin mobile image URL column to marketing_banners table
ALTER TABLE marketing_banners 
ADD COLUMN admin_mobile_image_url TEXT;