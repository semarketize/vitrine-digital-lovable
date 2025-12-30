-- Create product availability alerts table
CREATE TABLE public.product_availability_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL DEFAULT 'back_in_stock',
  target_price NUMERIC,
  is_active BOOLEAN DEFAULT true,
  notified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, product_id, alert_type),
  CONSTRAINT valid_alert_type CHECK (alert_type IN ('back_in_stock', 'price_drop'))
);

-- Create indexes
CREATE INDEX idx_availability_alerts_user ON public.product_availability_alerts(user_id);
CREATE INDEX idx_availability_alerts_product ON public.product_availability_alerts(product_id);
CREATE INDEX idx_availability_alerts_active ON public.product_availability_alerts(product_id) WHERE is_active = true;

-- Enable RLS
ALTER TABLE public.product_availability_alerts ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own alerts"
ON public.product_availability_alerts FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own alerts"
ON public.product_availability_alerts FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own alerts"
ON public.product_availability_alerts FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own alerts"
ON public.product_availability_alerts FOR DELETE
USING (auth.uid() = user_id);

-- Update notify_back_in_stock to also process availability alerts
CREATE OR REPLACE FUNCTION public.notify_back_in_stock()
RETURNS TRIGGER AS $$
BEGIN
  IF (OLD.stock_quantity IS NULL OR OLD.stock_quantity = 0) AND NEW.stock_quantity > 0 THEN
    -- Notify via favorites (existing logic)
    INSERT INTO user_notifications (user_id, type, title, message, link_url, metadata, expires_at)
    SELECT 
      cf.customer_id,
      'back_in_stock',
      'Produto disponível! 📦',
      NEW.name || ' está de volta ao estoque!',
      '/produto/' || NEW.id,
      jsonb_build_object('product_id', NEW.id),
      NOW() + INTERVAL '3 days'
    FROM customer_favorites cf
    LEFT JOIN notification_preferences np ON np.user_id = cf.customer_id
    WHERE cf.product_id = NEW.id
      AND (np.back_in_stock IS NULL OR np.back_in_stock = true);
    
    -- Notify via specific availability alerts (NEW)
    INSERT INTO user_notifications (user_id, type, title, message, link_url, metadata, expires_at)
    SELECT 
      paa.user_id,
      'back_in_stock',
      'Produto disponível! 📦',
      NEW.name || ' está de volta ao estoque!',
      '/produto/' || NEW.id,
      jsonb_build_object('product_id', NEW.id, 'from_alert', true),
      NOW() + INTERVAL '3 days'
    FROM product_availability_alerts paa
    WHERE paa.product_id = NEW.id
      AND paa.alert_type = 'back_in_stock'
      AND paa.is_active = true
      AND NOT EXISTS (
        SELECT 1 FROM customer_favorites cf 
        WHERE cf.product_id = NEW.id AND cf.customer_id = paa.user_id
      );
    
    -- Mark alerts as notified
    UPDATE product_availability_alerts
    SET is_active = false, notified_at = NOW()
    WHERE product_id = NEW.id 
      AND alert_type = 'back_in_stock'
      AND is_active = true;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Update notify_price_drop to also process price alerts
CREATE OR REPLACE FUNCTION public.notify_price_drop()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.current_price < OLD.current_price THEN
    -- Notify via favorites (existing logic)
    INSERT INTO user_notifications (user_id, type, title, message, link_url, metadata, expires_at)
    SELECT 
      cf.customer_id,
      'price_drop',
      'Preço mais baixo! 📉',
      NEW.name || ' caiu de R$ ' || ROUND(OLD.current_price::numeric, 2) || ' para R$ ' || ROUND(NEW.current_price::numeric, 2),
      '/produto/' || NEW.id,
      jsonb_build_object('product_id', NEW.id, 'old_price', OLD.current_price, 'new_price', NEW.current_price),
      NOW() + INTERVAL '3 days'
    FROM customer_favorites cf
    LEFT JOIN notification_preferences np ON np.user_id = cf.customer_id
    WHERE cf.product_id = NEW.id
      AND (np.price_drops IS NULL OR np.price_drops = true);
    
    -- Notify via price alerts (NEW) - only if price reached target or below
    INSERT INTO user_notifications (user_id, type, title, message, link_url, metadata, expires_at)
    SELECT 
      paa.user_id,
      'price_drop',
      'Preço atingido! 🎯',
      NEW.name || ' está no preço desejado: R$ ' || ROUND(NEW.current_price::numeric, 2),
      '/produto/' || NEW.id,
      jsonb_build_object('product_id', NEW.id, 'old_price', OLD.current_price, 'new_price', NEW.current_price, 'target_price', paa.target_price),
      NOW() + INTERVAL '3 days'
    FROM product_availability_alerts paa
    WHERE paa.product_id = NEW.id
      AND paa.alert_type = 'price_drop'
      AND paa.is_active = true
      AND (paa.target_price IS NULL OR NEW.current_price <= paa.target_price)
      AND NOT EXISTS (
        SELECT 1 FROM customer_favorites cf 
        WHERE cf.product_id = NEW.id AND cf.customer_id = paa.user_id
      );
    
    -- Mark price alerts as notified
    UPDATE product_availability_alerts
    SET is_active = false, notified_at = NOW()
    WHERE product_id = NEW.id 
      AND alert_type = 'price_drop'
      AND is_active = true
      AND (target_price IS NULL OR NEW.current_price <= target_price);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;