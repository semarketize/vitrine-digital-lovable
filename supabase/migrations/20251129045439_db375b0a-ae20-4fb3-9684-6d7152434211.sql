-- Criar tabelas de marketing
CREATE TABLE marketing_banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  image_url TEXT NOT NULL,
  link_url TEXT,
  position TEXT DEFAULT 'marketplace',
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE marketing_popups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  image_url TEXT,
  button_text TEXT DEFAULT 'Entendi',
  button_url TEXT,
  position TEXT DEFAULT 'marketplace',
  display_frequency TEXT DEFAULT 'once',
  is_active BOOLEAN DEFAULT true,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE marketing_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'info',
  target_audience TEXT DEFAULT 'all',
  target_store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
  link_url TEXT,
  is_active BOOLEAN DEFAULT true,
  read_by JSONB DEFAULT '[]'::jsonb,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE marketing_banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_popups ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies para banners
CREATE POLICY "Admins can manage all banners" ON marketing_banners
  FOR ALL USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Public can view active banners" ON marketing_banners
  FOR SELECT USING (
    is_active = true 
    AND (start_date IS NULL OR start_date <= now())
    AND (end_date IS NULL OR end_date >= now())
  );

-- RLS Policies para popups
CREATE POLICY "Admins can manage all popups" ON marketing_popups
  FOR ALL USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Public can view active popups" ON marketing_popups
  FOR SELECT USING (
    is_active = true 
    AND (start_date IS NULL OR start_date <= now())
    AND (end_date IS NULL OR end_date >= now())
  );

-- RLS Policies para notifications
CREATE POLICY "Admins can manage all notifications" ON marketing_notifications
  FOR ALL USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view notifications targeted to them" ON marketing_notifications
  FOR SELECT USING (
    is_active = true 
    AND (start_date IS NULL OR start_date <= now())
    AND (end_date IS NULL OR end_date >= now())
    AND (
      target_audience = 'all'
      OR (target_audience = 'customers' AND EXISTS (SELECT 1 FROM customers WHERE id = auth.uid()))
      OR (target_audience = 'store_owners' AND EXISTS (SELECT 1 FROM stores WHERE user_id = auth.uid()))
    )
  );

-- Storage bucket para marketing
INSERT INTO storage.buckets (id, name, public) 
VALUES ('marketing-assets', 'marketing-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies para marketing-assets
CREATE POLICY "Admins can upload marketing assets" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'marketing-assets' 
    AND has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Admins can update marketing assets" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'marketing-assets' 
    AND has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Admins can delete marketing assets" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'marketing-assets' 
    AND has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Public can view marketing assets" ON storage.objects
  FOR SELECT USING (bucket_id = 'marketing-assets');

-- Adicionar admin role para fazemarcola@gmail.com
INSERT INTO user_roles (user_id, role) 
VALUES ('e450cf15-759e-4f7d-8500-1dd6ef473585', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;