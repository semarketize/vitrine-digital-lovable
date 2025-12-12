-- Create marketplace_store_profiles table
CREATE TABLE public.marketplace_store_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE UNIQUE,
  
  -- Banner e visual
  banner_url text,
  
  -- Redes sociais e links
  instagram_url text,
  facebook_url text,
  tiktok_url text,
  website_url text,
  google_maps_url text,
  
  -- Configurações de exibição
  show_coupons boolean DEFAULT true,
  show_offers boolean DEFAULT true,
  show_reviews boolean DEFAULT true,
  show_business_hours boolean DEFAULT true,
  
  -- Timestamps
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create marketplace_highlights table
CREATE TABLE public.marketplace_highlights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  
  -- Dados do destaque
  title text,
  image_url text NOT NULL,
  
  -- Destino ao clicar
  destination_type text NOT NULL CHECK (destination_type IN ('whatsapp', 'store', 'product', 'external_url')),
  destination_url text,
  destination_message text,
  
  -- Ordenação e status
  order_position integer DEFAULT 0,
  is_active boolean DEFAULT true,
  
  -- Período de exibição
  start_date timestamptz,
  end_date timestamptz,
  
  created_at timestamptz DEFAULT now()
);

-- Create store_reviews table (business reviews)
CREATE TABLE public.store_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES customers(id),
  
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text,
  
  is_approved boolean DEFAULT true,
  store_response text,
  response_at timestamptz,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  
  UNIQUE(store_id, customer_id)
);

-- Add rating columns to stores
ALTER TABLE stores ADD COLUMN store_rating_average numeric(2,1) DEFAULT 0;
ALTER TABLE stores ADD COLUMN store_rating_count integer DEFAULT 0;

-- Enable RLS
ALTER TABLE marketplace_store_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace_highlights ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_reviews ENABLE ROW LEVEL SECURITY;

-- RLS Policies for marketplace_store_profiles
CREATE POLICY "Public can view marketplace profiles"
ON marketplace_store_profiles FOR SELECT
USING (true);

CREATE POLICY "Store owners manage own profile"
ON marketplace_store_profiles FOR ALL
USING (EXISTS (SELECT 1 FROM stores WHERE stores.id = marketplace_store_profiles.store_id AND stores.user_id = auth.uid()));

CREATE POLICY "Admins can manage all profiles"
ON marketplace_store_profiles FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS Policies for marketplace_highlights
CREATE POLICY "Public can view active highlights"
ON marketplace_highlights FOR SELECT
USING (is_active = true AND (start_date IS NULL OR start_date <= now()) AND (end_date IS NULL OR end_date >= now()));

CREATE POLICY "Store owners manage own highlights"
ON marketplace_highlights FOR ALL
USING (EXISTS (SELECT 1 FROM stores WHERE stores.id = marketplace_highlights.store_id AND stores.user_id = auth.uid()));

CREATE POLICY "Admins can manage all highlights"
ON marketplace_highlights FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS Policies for store_reviews
CREATE POLICY "Public can view approved reviews"
ON store_reviews FOR SELECT
USING (is_approved = true);

CREATE POLICY "Customers can insert own reviews"
ON store_reviews FOR INSERT
WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Customers can update own reviews"
ON store_reviews FOR UPDATE
USING (auth.uid() = customer_id)
WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Customers can delete own reviews"
ON store_reviews FOR DELETE
USING (auth.uid() = customer_id);

CREATE POLICY "Store owners view and respond to reviews"
ON store_reviews FOR SELECT
USING (EXISTS (SELECT 1 FROM stores WHERE stores.id = store_reviews.store_id AND stores.user_id = auth.uid()));

CREATE POLICY "Store owners can respond to reviews"
ON store_reviews FOR UPDATE
USING (EXISTS (SELECT 1 FROM stores WHERE stores.id = store_reviews.store_id AND stores.user_id = auth.uid()));

CREATE POLICY "Admins can manage all reviews"
ON store_reviews FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Trigger to update store rating
CREATE OR REPLACE FUNCTION public.update_store_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_store_id uuid;
BEGIN
  target_store_id := COALESCE(NEW.store_id, OLD.store_id);
  
  UPDATE stores SET
    store_rating_average = COALESCE((
      SELECT ROUND(AVG(rating)::numeric, 1)
      FROM store_reviews
      WHERE store_id = target_store_id
      AND is_approved = true
    ), 0),
    store_rating_count = COALESCE((
      SELECT COUNT(*)
      FROM store_reviews
      WHERE store_id = target_store_id
      AND is_approved = true
    ), 0)
  WHERE id = target_store_id;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER update_store_rating_trigger
AFTER INSERT OR UPDATE OR DELETE ON store_reviews
FOR EACH ROW EXECUTE FUNCTION update_store_rating();

-- Trigger to update updated_at
CREATE TRIGGER update_marketplace_store_profiles_updated_at
BEFORE UPDATE ON marketplace_store_profiles
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_store_reviews_updated_at
BEFORE UPDATE ON store_reviews
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create indexes for performance
CREATE INDEX idx_marketplace_highlights_store_id ON marketplace_highlights(store_id);
CREATE INDEX idx_marketplace_highlights_active ON marketplace_highlights(is_active, start_date, end_date);
CREATE INDEX idx_store_reviews_store_id ON store_reviews(store_id);
CREATE INDEX idx_store_reviews_customer_id ON store_reviews(customer_id);