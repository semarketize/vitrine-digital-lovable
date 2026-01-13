-- Add sku_settings column to products table for storing SKU configuration
ALTER TABLE public.products 
ADD COLUMN IF NOT EXISTS sku_settings JSONB DEFAULT NULL;

-- Add comment explaining the column
COMMENT ON COLUMN public.products.sku_settings IS 'JSON object containing SKU configuration: enable_sku (boolean), sku_prefix (string), skus_per_combination (object mapping combination keys to SKU strings)';