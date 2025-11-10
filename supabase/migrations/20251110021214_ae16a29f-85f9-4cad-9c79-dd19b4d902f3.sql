-- Add minimum order value column to stores table
ALTER TABLE stores 
ADD COLUMN IF NOT EXISTS minimum_order_value numeric DEFAULT NULL;

COMMENT ON COLUMN stores.minimum_order_value IS 'Valor mínimo de compra em R$ para pedidos da loja';