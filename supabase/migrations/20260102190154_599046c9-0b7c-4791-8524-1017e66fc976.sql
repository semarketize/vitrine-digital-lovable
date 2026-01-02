-- Add has_free_shipping column to products table
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS has_free_shipping BOOLEAN DEFAULT FALSE;

COMMENT ON COLUMN products.has_free_shipping IS 
'Quando TRUE, este produto específico tem frete grátis independente do valor do carrinho';