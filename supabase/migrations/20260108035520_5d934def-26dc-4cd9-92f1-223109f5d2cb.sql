-- Add target_categories column to marketing_banners for category-specific targeting
ALTER TABLE marketing_banners 
ADD COLUMN IF NOT EXISTS target_categories TEXT[] DEFAULT NULL;

COMMENT ON COLUMN marketing_banners.target_categories IS 
'Lista de IDs de categorias específicas onde o banner será exibido. NULL ou vazio = todas as categorias.';

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_marketing_banners_target_categories 
ON marketing_banners USING GIN (target_categories);