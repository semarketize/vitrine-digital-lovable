-- Add popup_type column (standard or image_only)
ALTER TABLE public.marketing_popups 
ADD COLUMN popup_type text DEFAULT 'standard';

-- Make title nullable for image-only popups
ALTER TABLE public.marketing_popups 
ALTER COLUMN title DROP NOT NULL;

-- Make content nullable for image-only popups
ALTER TABLE public.marketing_popups 
ALTER COLUMN content DROP NOT NULL;

-- Add image_link_url for clickable images
ALTER TABLE public.marketing_popups 
ADD COLUMN image_link_url text;