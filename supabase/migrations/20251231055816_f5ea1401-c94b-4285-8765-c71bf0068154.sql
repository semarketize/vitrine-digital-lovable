-- Adicionar constraint unique no coupon_id para permitir ON CONFLICT
ALTER TABLE marketplace_coupons 
ADD CONSTRAINT marketplace_coupons_coupon_id_unique UNIQUE (coupon_id);

-- Função para sincronizar cupom da vitrine para marketplace
CREATE OR REPLACE FUNCTION sync_coupon_to_marketplace()
RETURNS TRIGGER AS $$
DECLARE
  v_profile_id uuid;
BEGIN
  -- Buscar o profile_id do marketplace baseado no store_id
  SELECT id INTO v_profile_id 
  FROM marketplace_business_profiles 
  WHERE store_id = NEW.store_id;
  
  -- Se não tem perfil de marketplace, não sincroniza
  IF v_profile_id IS NULL THEN
    RETURN NEW;
  END IF;
  
  -- Se cupom inativo, remove do marketplace
  IF NEW.is_active = false THEN
    DELETE FROM marketplace_coupons WHERE coupon_id = NEW.id;
    RETURN NEW;
  END IF;
  
  -- Upsert no marketplace_coupons
  INSERT INTO marketplace_coupons (
    profile_id,
    coupon_id,
    code,
    description,
    discount_type,
    discount_value,
    min_order_value,
    max_uses,
    used_count,
    start_date,
    end_date,
    is_active
  ) VALUES (
    v_profile_id,
    NEW.id,
    NEW.code,
    NEW.description,
    NEW.discount_type::text,
    NEW.discount_value,
    NEW.min_purchase_amount,
    NEW.usage_limit,
    NEW.usage_count,
    NEW.valid_from,
    NEW.valid_until,
    NEW.is_active
  )
  ON CONFLICT (coupon_id) 
  DO UPDATE SET
    code = EXCLUDED.code,
    description = EXCLUDED.description,
    discount_type = EXCLUDED.discount_type,
    discount_value = EXCLUDED.discount_value,
    min_order_value = EXCLUDED.min_order_value,
    max_uses = EXCLUDED.max_uses,
    used_count = EXCLUDED.used_count,
    start_date = EXCLUDED.start_date,
    end_date = EXCLUDED.end_date,
    is_active = EXCLUDED.is_active;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger para INSERT e UPDATE
CREATE TRIGGER trigger_sync_coupon_to_marketplace
AFTER INSERT OR UPDATE ON discount_coupons
FOR EACH ROW
EXECUTE FUNCTION sync_coupon_to_marketplace();

-- Função para deletar cupom do marketplace quando deletado da vitrine
CREATE OR REPLACE FUNCTION delete_coupon_from_marketplace()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM marketplace_coupons WHERE coupon_id = OLD.id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger para DELETE
CREATE TRIGGER trigger_delete_coupon_from_marketplace
AFTER DELETE ON discount_coupons
FOR EACH ROW
EXECUTE FUNCTION delete_coupon_from_marketplace();

-- Função para sincronizar uso de cupom de volta para vitrine
CREATE OR REPLACE FUNCTION sync_coupon_usage()
RETURNS TRIGGER AS $$
BEGIN
  -- Se marketplace_coupon tem coupon_id, atualizar discount_coupons também
  IF NEW.used_count != OLD.used_count AND NEW.coupon_id IS NOT NULL THEN
    UPDATE discount_coupons 
    SET usage_count = NEW.used_count
    WHERE id = NEW.coupon_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger para sincronização reversa de uso
CREATE TRIGGER trigger_sync_coupon_usage
AFTER UPDATE ON marketplace_coupons
FOR EACH ROW
EXECUTE FUNCTION sync_coupon_usage();

-- Sincronização inicial de cupons existentes
INSERT INTO marketplace_coupons (
  profile_id, coupon_id, code, description, discount_type, 
  discount_value, min_order_value, max_uses, used_count, 
  start_date, end_date, is_active
)
SELECT 
  mbp.id,
  dc.id,
  dc.code,
  dc.description,
  dc.discount_type::text,
  dc.discount_value,
  dc.min_purchase_amount,
  dc.usage_limit,
  dc.usage_count,
  dc.valid_from,
  dc.valid_until,
  dc.is_active
FROM discount_coupons dc
INNER JOIN stores s ON dc.store_id = s.id
INNER JOIN marketplace_business_profiles mbp ON mbp.store_id = s.id
WHERE dc.is_active = true
  AND NOT EXISTS (
    SELECT 1 FROM marketplace_coupons mc WHERE mc.coupon_id = dc.id
  );