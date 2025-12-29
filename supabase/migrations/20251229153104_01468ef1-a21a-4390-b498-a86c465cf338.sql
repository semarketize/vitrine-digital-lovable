
-- Create subscription_plans table
CREATE TABLE public.subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  is_active boolean DEFAULT true,
  is_default boolean DEFAULT false,
  display_order integer DEFAULT 0,
  
  -- Resource Limits
  max_products integer,
  max_images_per_product integer,
  max_categories integer,
  max_coupons integer,
  max_banners integer,
  
  -- Feature Flags
  features jsonb DEFAULT '{}'::jsonb,
  
  -- Trial and Pricing (future)
  trial_days integer DEFAULT 0,
  price_monthly numeric DEFAULT 0,
  price_yearly numeric DEFAULT 0,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create store_subscriptions table
CREATE TABLE public.store_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES public.stores(id) ON DELETE CASCADE NOT NULL UNIQUE,
  plan_id uuid REFERENCES public.subscription_plans(id) NOT NULL,
  status text DEFAULT 'active' CHECK (status IN ('active', 'trial', 'expired', 'cancelled')),
  started_at timestamptz DEFAULT now(),
  trial_ends_at timestamptz,
  expires_at timestamptz,
  assigned_by uuid,
  custom_limits jsonb DEFAULT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create subscription_history table
CREATE TABLE public.subscription_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES public.stores(id) ON DELETE CASCADE NOT NULL,
  old_plan_id uuid REFERENCES public.subscription_plans(id),
  new_plan_id uuid REFERENCES public.subscription_plans(id),
  changed_by uuid NOT NULL,
  reason text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for subscription_plans
CREATE POLICY "Admins can manage all plans" ON public.subscription_plans
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Public can view active plans" ON public.subscription_plans
  FOR SELECT USING (is_active = true);

-- RLS Policies for store_subscriptions
CREATE POLICY "Admins can manage all subscriptions" ON public.store_subscriptions
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Store owners can view own subscription" ON public.store_subscriptions
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM stores WHERE stores.id = store_subscriptions.store_id AND stores.user_id = auth.uid()
  ));

-- RLS Policies for subscription_history
CREATE POLICY "Admins can manage all history" ON public.subscription_history
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Store owners can view own history" ON public.subscription_history
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM stores WHERE stores.id = subscription_history.store_id AND stores.user_id = auth.uid()
  ));

-- Insert initial plans
INSERT INTO public.subscription_plans (name, slug, description, is_default, display_order, max_products, max_images_per_product, max_categories, max_coupons, max_banners, features) VALUES
(
  'Básico',
  'basico',
  'Presença no marketplace com cupons de desconto',
  true,
  1,
  NULL,
  5,
  5,
  5,
  1,
  '{"marketplace_profile": true, "marketplace_highlights": true, "store_reviews": true, "coupons": true, "own_store": false, "orders_management": false, "reports": false, "shipping_zones": false, "advanced_settings": false, "email_notifications": false, "activity_logs": false, "product_variants": false}'::jsonb
),
(
  'Profissional',
  'profissional',
  'Acesso completo à loja própria e gestão de pedidos',
  false,
  2,
  50,
  10,
  20,
  20,
  5,
  '{"marketplace_profile": true, "marketplace_highlights": true, "store_reviews": true, "coupons": true, "own_store": true, "orders_management": true, "reports": true, "shipping_zones": true, "advanced_settings": true, "email_notifications": true, "activity_logs": true, "product_variants": true}'::jsonb
);

-- Function to auto-assign default plan to new stores
CREATE OR REPLACE FUNCTION public.assign_default_plan_to_store()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  default_plan_id uuid;
BEGIN
  SELECT id INTO default_plan_id FROM subscription_plans WHERE is_default = true AND is_active = true LIMIT 1;
  
  IF default_plan_id IS NOT NULL THEN
    INSERT INTO store_subscriptions (store_id, plan_id, status, assigned_by)
    VALUES (NEW.id, default_plan_id, 'active', NEW.user_id);
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger to auto-assign plan on store creation
CREATE TRIGGER on_store_created_assign_plan
  AFTER INSERT ON public.stores
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_default_plan_to_store();

-- Assign default plan to existing stores that don't have a subscription
INSERT INTO store_subscriptions (store_id, plan_id, status)
SELECT s.id, p.id, 'active'
FROM stores s
CROSS JOIN subscription_plans p
WHERE p.is_default = true AND p.is_active = true
AND NOT EXISTS (SELECT 1 FROM store_subscriptions ss WHERE ss.store_id = s.id);

-- Add updated_at trigger
CREATE TRIGGER update_subscription_plans_updated_at
  BEFORE UPDATE ON public.subscription_plans
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_store_subscriptions_updated_at
  BEFORE UPDATE ON public.store_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
