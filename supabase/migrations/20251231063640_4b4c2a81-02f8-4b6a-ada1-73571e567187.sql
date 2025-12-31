-- =============================================
-- MARKETPLACE GALLERY TABLE
-- Stores gallery images for marketplace business profiles
-- =============================================

CREATE TABLE public.marketplace_gallery (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID REFERENCES public.marketplace_business_profiles(id) ON DELETE CASCADE,
  store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  caption TEXT,
  order_position INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.marketplace_gallery ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Public can view active gallery images"
ON public.marketplace_gallery
FOR SELECT
USING (
  is_active = true AND (
    (profile_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM marketplace_business_profiles mbp
      WHERE mbp.id = marketplace_gallery.profile_id AND mbp.is_published = true
    ))
    OR
    (store_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM marketplace_store_profiles msp
      WHERE msp.store_id = marketplace_gallery.store_id AND msp.is_published = true
    ))
  )
);

CREATE POLICY "Owners can manage own gallery"
ON public.marketplace_gallery
FOR ALL
USING (
  (EXISTS (
    SELECT 1 FROM stores
    WHERE stores.id = marketplace_gallery.store_id AND stores.user_id = auth.uid()
  ))
  OR
  (EXISTS (
    SELECT 1 FROM marketplace_business_profiles mbp
    WHERE mbp.id = marketplace_gallery.profile_id AND mbp.user_id = auth.uid()
  ))
);

CREATE POLICY "Admins can manage all gallery"
ON public.marketplace_gallery
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- =============================================
-- MARKETPLACE CONTACT REQUESTS TABLE
-- Stores contact/quote requests from customers
-- =============================================

CREATE TABLE public.marketplace_contact_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID REFERENCES public.marketplace_business_profiles(id) ON DELETE CASCADE,
  store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  customer_email TEXT,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'contacted', 'completed', 'archived')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.marketplace_contact_requests ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can submit contact requests"
ON public.marketplace_contact_requests
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Owners can view own contact requests"
ON public.marketplace_contact_requests
FOR SELECT
USING (
  (EXISTS (
    SELECT 1 FROM stores
    WHERE stores.id = marketplace_contact_requests.store_id AND stores.user_id = auth.uid()
  ))
  OR
  (EXISTS (
    SELECT 1 FROM marketplace_business_profiles mbp
    WHERE mbp.id = marketplace_contact_requests.profile_id AND mbp.user_id = auth.uid()
  ))
);

CREATE POLICY "Owners can update own contact requests"
ON public.marketplace_contact_requests
FOR UPDATE
USING (
  (EXISTS (
    SELECT 1 FROM stores
    WHERE stores.id = marketplace_contact_requests.store_id AND stores.user_id = auth.uid()
  ))
  OR
  (EXISTS (
    SELECT 1 FROM marketplace_business_profiles mbp
    WHERE mbp.id = marketplace_contact_requests.profile_id AND mbp.user_id = auth.uid()
  ))
);

CREATE POLICY "Admins can manage all contact requests"
ON public.marketplace_contact_requests
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Add show_gallery and show_contact_form to marketplace_store_profiles
ALTER TABLE public.marketplace_store_profiles
ADD COLUMN IF NOT EXISTS show_gallery BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS show_contact_form BOOLEAN DEFAULT true;

-- Add show_gallery and show_contact_form to marketplace_business_profiles
ALTER TABLE public.marketplace_business_profiles
ADD COLUMN IF NOT EXISTS show_gallery BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS show_contact_form BOOLEAN DEFAULT true;

-- Index for performance
CREATE INDEX idx_marketplace_gallery_profile ON public.marketplace_gallery(profile_id) WHERE is_active = true;
CREATE INDEX idx_marketplace_gallery_store ON public.marketplace_gallery(store_id) WHERE is_active = true;
CREATE INDEX idx_marketplace_contact_requests_store ON public.marketplace_contact_requests(store_id);
CREATE INDEX idx_marketplace_contact_requests_profile ON public.marketplace_contact_requests(profile_id);
CREATE INDEX idx_marketplace_contact_requests_status ON public.marketplace_contact_requests(status);