-- Add image_height column to marketing_popups
ALTER TABLE public.marketing_popups 
ADD COLUMN image_height text DEFAULT 'h-48';

COMMENT ON COLUMN public.marketing_popups.image_height IS 'Tailwind height class for popup image (h-32, h-48, h-64)';