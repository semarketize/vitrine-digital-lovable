-- Corrigir função com search_path seguro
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
$$ LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public;