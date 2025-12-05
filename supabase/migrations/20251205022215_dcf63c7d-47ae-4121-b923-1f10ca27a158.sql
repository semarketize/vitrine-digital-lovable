-- Add display_type and image_url columns to marketplace_categories
ALTER TABLE marketplace_categories
ADD COLUMN display_type text NOT NULL DEFAULT 'icon',
ADD COLUMN image_url text;

-- Add constraint to ensure valid display_type values
ALTER TABLE marketplace_categories
ADD CONSTRAINT marketplace_categories_display_type_check 
CHECK (display_type IN ('icon', 'image'));