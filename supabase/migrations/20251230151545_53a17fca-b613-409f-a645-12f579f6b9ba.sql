-- Create user_notifications table for personalized notifications
CREATE TABLE public.user_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link_url TEXT,
  image_url TEXT,
  metadata JSONB DEFAULT '{}',
  is_read BOOLEAN DEFAULT false,
  is_push_sent BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  CONSTRAINT valid_notification_type CHECK (type IN ('coupon_expiring', 'store_promotion', 'product_recommendation', 'price_drop', 'back_in_stock', 'new_product', 'order_update'))
);

-- Create indexes for performance
CREATE INDEX idx_user_notifications_user ON public.user_notifications(user_id);
CREATE INDEX idx_user_notifications_unread ON public.user_notifications(user_id) WHERE is_read = false;
CREATE INDEX idx_user_notifications_expires ON public.user_notifications(expires_at) WHERE expires_at IS NOT NULL;
CREATE INDEX idx_user_notifications_created ON public.user_notifications(created_at DESC);

-- Enable RLS
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_notifications
CREATE POLICY "Users can view own notifications"
ON public.user_notifications FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
ON public.user_notifications FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own notifications"
ON public.user_notifications FOR DELETE
USING (auth.uid() = user_id);

CREATE POLICY "System can insert notifications"
ON public.user_notifications FOR INSERT
WITH CHECK (true);

-- Create notification_preferences table
CREATE TABLE public.notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  coupon_expiring BOOLEAN DEFAULT true,
  store_promotions BOOLEAN DEFAULT true,
  product_recommendations BOOLEAN DEFAULT true,
  price_drops BOOLEAN DEFAULT true,
  back_in_stock BOOLEAN DEFAULT true,
  push_enabled BOOLEAN DEFAULT true,
  email_enabled BOOLEAN DEFAULT false,
  quiet_hours_start TIME,
  quiet_hours_end TIME,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies for notification_preferences
CREATE POLICY "Users can view own preferences"
ON public.notification_preferences FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own preferences"
ON public.notification_preferences FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own preferences"
ON public.notification_preferences FOR UPDATE
USING (auth.uid() = user_id);

-- Function to notify followers when store creates new promotion banner
CREATE OR REPLACE FUNCTION public.notify_store_followers()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  store_record RECORD;
BEGIN
  -- Get store info
  SELECT name, slug INTO store_record FROM stores WHERE id = NEW.store_id;
  
  -- Insert notification for each follower who has store_promotions enabled
  INSERT INTO user_notifications (user_id, type, title, message, link_url, metadata, expires_at)
  SELECT 
    cf.customer_id,
    'store_promotion',
    store_record.name || ' tem novidades!',
    COALESCE(NEW.title, 'Nova promoção disponível'),
    '/loja/' || store_record.slug,
    jsonb_build_object('store_id', NEW.store_id, 'banner_id', NEW.id),
    NOW() + INTERVAL '7 days'
  FROM customer_favorites cf
  LEFT JOIN notification_preferences np ON np.user_id = cf.customer_id
  WHERE cf.store_id = NEW.store_id
    AND (np.store_promotions IS NULL OR np.store_promotions = true);
  
  RETURN NEW;
END;
$$;

-- Trigger for new promotion banners
CREATE TRIGGER on_new_promotion_banner
AFTER INSERT ON public.promotion_banners
FOR EACH ROW
WHEN (NEW.is_active = true)
EXECUTE FUNCTION public.notify_store_followers();

-- Function to notify users when favorited product price drops
CREATE OR REPLACE FUNCTION public.notify_price_drop()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.current_price < OLD.current_price THEN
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
  END IF;
  RETURN NEW;
END;
$$;

-- Trigger for price drops
CREATE TRIGGER on_price_drop
AFTER UPDATE OF current_price ON public.products
FOR EACH ROW
WHEN (NEW.current_price < OLD.current_price)
EXECUTE FUNCTION public.notify_price_drop();

-- Function to notify users when favorited product is back in stock
CREATE OR REPLACE FUNCTION public.notify_back_in_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (OLD.stock_quantity IS NULL OR OLD.stock_quantity = 0) AND NEW.stock_quantity > 0 THEN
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
  END IF;
  RETURN NEW;
END;
$$;

-- Trigger for back in stock
CREATE TRIGGER on_back_in_stock
AFTER UPDATE OF stock_quantity ON public.products
FOR EACH ROW
WHEN ((OLD.stock_quantity IS NULL OR OLD.stock_quantity = 0) AND NEW.stock_quantity > 0)
EXECUTE FUNCTION public.notify_back_in_stock();