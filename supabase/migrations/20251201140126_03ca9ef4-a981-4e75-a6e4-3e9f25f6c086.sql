-- Adicionar campos avançados na tabela discount_coupons
ALTER TABLE discount_coupons
ADD COLUMN IF NOT EXISTS min_purchase_amount NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS max_discount_amount NUMERIC,
ADD COLUMN IF NOT EXISTS usage_limit INTEGER,
ADD COLUMN IF NOT EXISTS usage_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS description TEXT;

-- Criar índice para melhorar performance de buscas por código
CREATE INDEX IF NOT EXISTS idx_discount_coupons_code ON discount_coupons(code);
CREATE INDEX IF NOT EXISTS idx_discount_coupons_store_active ON discount_coupons(store_id, is_active);

-- Criar trigger para incrementar usage_count quando pedido é criado
CREATE OR REPLACE FUNCTION increment_coupon_usage()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.coupon_code IS NOT NULL THEN
    UPDATE discount_coupons
    SET usage_count = usage_count + 1
    WHERE code = NEW.coupon_code
      AND store_id = NEW.store_id
      AND is_active = true;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_increment_coupon_usage ON orders;
CREATE TRIGGER trigger_increment_coupon_usage
  AFTER INSERT ON orders
  FOR EACH ROW
  EXECUTE FUNCTION increment_coupon_usage();