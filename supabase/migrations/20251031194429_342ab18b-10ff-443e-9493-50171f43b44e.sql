-- Migration 1: Add shipping settings to stores
ALTER TABLE stores 
ADD COLUMN IF NOT EXISTS free_shipping_threshold NUMERIC DEFAULT NULL,
ADD COLUMN IF NOT EXISTS default_shipping_fee NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS shipping_calculation_method TEXT DEFAULT 'zones' CHECK (shipping_calculation_method IN ('zones', 'cities', 'both'));

COMMENT ON COLUMN stores.free_shipping_threshold IS 'Valor mínimo para frete grátis (NULL = desabilitado)';
COMMENT ON COLUMN stores.default_shipping_fee IS 'Frete padrão quando não encontra zona/cidade';
COMMENT ON COLUMN stores.shipping_calculation_method IS 'Método prioritário: zones (distância), cities (cidade), both (tenta cidade, senão distância)';

-- Migration 2: Enhance stock management
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER DEFAULT 5;

COMMENT ON COLUMN products.low_stock_threshold IS 'Alerta quando estoque <= este valor';

-- Create view for low stock products
CREATE OR REPLACE VIEW low_stock_products AS
SELECT 
  p.id,
  p.name,
  p.stock_quantity,
  p.low_stock_threshold,
  p.current_price,
  p.store_id,
  s.name as store_name,
  CASE 
    WHEN p.stock_quantity = 0 THEN 'out_of_stock'
    WHEN p.stock_quantity <= p.low_stock_threshold THEN 'low_stock'
    ELSE 'ok'
  END as stock_status
FROM products p
JOIN stores s ON p.store_id = s.id
WHERE 
  p.stock_quantity IS NOT NULL 
  AND p.stock_quantity <= p.low_stock_threshold
  AND p.is_active = true
ORDER BY p.stock_quantity ASC, p.name ASC;

-- Function to restore stock when order is cancelled
CREATE OR REPLACE FUNCTION restore_order_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status != 'cancelled' THEN
    UPDATE products p
    SET stock_quantity = p.stock_quantity + oi.quantity
    FROM order_items oi
    WHERE oi.order_id = NEW.id
      AND oi.product_id = p.id
      AND p.stock_quantity IS NOT NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_order_cancelled_restore_stock ON orders;
CREATE TRIGGER on_order_cancelled_restore_stock
AFTER UPDATE ON orders
FOR EACH ROW
WHEN (NEW.status = 'cancelled' AND OLD.status != 'cancelled')
EXECUTE FUNCTION restore_order_stock();

-- Migration 3: Enhance discount coupons
ALTER TABLE discount_coupons 
ADD COLUMN IF NOT EXISTS valid_from TIMESTAMPTZ DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS valid_until TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS usage_limit INTEGER DEFAULT NULL,
ADD COLUMN IF NOT EXISTS usage_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS min_purchase_amount NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS max_discount_amount NUMERIC DEFAULT NULL,
ADD COLUMN IF NOT EXISTS description TEXT DEFAULT NULL;

COMMENT ON COLUMN discount_coupons.valid_from IS 'Data de início da validade';
COMMENT ON COLUMN discount_coupons.valid_until IS 'Data de término (NULL = sem limite)';
COMMENT ON COLUMN discount_coupons.usage_limit IS 'Máximo de usos (NULL = ilimitado)';
COMMENT ON COLUMN discount_coupons.usage_count IS 'Contador de usos realizados';
COMMENT ON COLUMN discount_coupons.min_purchase_amount IS 'Valor mínimo da compra';
COMMENT ON COLUMN discount_coupons.max_discount_amount IS 'Desconto máximo em R$ (para % muito altos)';

-- Index for fast coupon lookup
CREATE INDEX IF NOT EXISTS idx_coupons_code_store_active 
ON discount_coupons(code, store_id, is_active);

-- Function to increment coupon usage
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

DROP TRIGGER IF EXISTS on_order_created_increment_coupon ON orders;
CREATE TRIGGER on_order_created_increment_coupon
AFTER INSERT ON orders
FOR EACH ROW
WHEN (NEW.coupon_code IS NOT NULL)
EXECUTE FUNCTION increment_coupon_usage();

-- View for coupon status
CREATE OR REPLACE VIEW coupon_status AS
SELECT 
  id,
  code,
  store_id,
  discount_type,
  discount_value,
  usage_count,
  usage_limit,
  valid_from,
  valid_until,
  is_active,
  min_purchase_amount,
  max_discount_amount,
  CASE 
    WHEN NOT is_active THEN 'inactive'
    WHEN valid_until IS NOT NULL AND valid_until < NOW() THEN 'expired'
    WHEN usage_limit IS NOT NULL AND usage_count >= usage_limit THEN 'depleted'
    WHEN valid_from > NOW() THEN 'scheduled'
    ELSE 'active'
  END as status
FROM discount_coupons;

-- Migration 4: Add email settings and logs
ALTER TABLE stores 
ADD COLUMN IF NOT EXISTS contact_email TEXT;

COMMENT ON COLUMN stores.contact_email IS 'Email para receber notificações de pedidos';

-- Email logs table
CREATE TABLE IF NOT EXISTS email_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  recipient_email TEXT NOT NULL,
  email_type TEXT NOT NULL CHECK (email_type IN ('order_confirmation', 'new_order', 'status_update')),
  sent_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'sent' CHECK (status IN ('sent', 'failed', 'bounced')),
  error_message TEXT
);

CREATE INDEX IF NOT EXISTS idx_email_logs_order ON email_logs(order_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_store_date ON email_logs(store_id, sent_at DESC);

-- Migration 5: Add about store content
ALTER TABLE stores 
ADD COLUMN IF NOT EXISTS about_mission TEXT,
ADD COLUMN IF NOT EXISTS about_vision TEXT,
ADD COLUMN IF NOT EXISTS about_values TEXT,
ADD COLUMN IF NOT EXISTS business_hours JSONB DEFAULT '{"monday": "08:00-18:00", "tuesday": "08:00-18:00", "wednesday": "08:00-18:00", "thursday": "08:00-18:00", "friday": "08:00-18:00", "saturday": "09:00-13:00", "sunday": "Fechado"}',
ADD COLUMN IF NOT EXISTS return_policy TEXT,
ADD COLUMN IF NOT EXISTS shipping_policy TEXT,
ADD COLUMN IF NOT EXISTS privacy_policy TEXT;

-- Migration 6: Add multi-user support
CREATE TABLE IF NOT EXISTS store_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID REFERENCES stores(id) ON DELETE CASCADE NOT NULL,
  user_id UUID NOT NULL,
  role TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('owner', 'admin', 'moderator', 'viewer')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  invited_by UUID,
  UNIQUE(store_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_store_users_store ON store_users(store_id);
CREATE INDEX IF NOT EXISTS idx_store_users_user ON store_users(user_id);

ALTER TABLE store_users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Store owners manage users" ON store_users;
CREATE POLICY "Store owners manage users"
ON store_users FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM stores
    WHERE stores.id = store_users.store_id
    AND stores.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Users view own access" ON store_users;
CREATE POLICY "Users view own access"
ON store_users FOR SELECT
USING (user_id = auth.uid());

-- Migration 7: Add analytics
CREATE TABLE IF NOT EXISTS store_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID REFERENCES stores(id) ON DELETE CASCADE NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('page_view', 'product_view', 'add_to_cart', 'order')),
  event_data JSONB,
  session_id TEXT,
  user_agent TEXT,
  ip_address INET,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_store_date ON store_analytics(store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_event ON store_analytics(event_type, store_id);

-- Migration 8: Add full-text search
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS search_vector tsvector;

CREATE INDEX IF NOT EXISTS idx_products_search 
ON products USING gin(search_vector);

CREATE OR REPLACE FUNCTION update_product_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := 
    setweight(to_tsvector('portuguese', coalesce(NEW.name, '')), 'A') ||
    setweight(to_tsvector('portuguese', coalesce(NEW.description, '')), 'B');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS products_search_update ON products;
CREATE TRIGGER products_search_update
BEFORE INSERT OR UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION update_product_search_vector();

-- Update existing products search vectors
UPDATE products SET search_vector = 
  setweight(to_tsvector('portuguese', coalesce(name, '')), 'A') ||
  setweight(to_tsvector('portuguese', coalesce(description, '')), 'B')
WHERE search_vector IS NULL;

-- Add performance indexes
CREATE INDEX IF NOT EXISTS idx_products_store_active_created 
ON products(store_id, is_active, created_at DESC);