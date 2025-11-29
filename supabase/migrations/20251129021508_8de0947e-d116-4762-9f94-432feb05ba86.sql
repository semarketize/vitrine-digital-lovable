-- Create marketplace_cities table
CREATE TABLE public.marketplace_cities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  state TEXT,
  state_name TEXT,
  is_active BOOLEAN DEFAULT true,
  stores_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create index for slug lookups
CREATE INDEX idx_marketplace_cities_slug ON public.marketplace_cities(slug);

-- Create index for name search (using trigram extension for fuzzy search)
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_marketplace_cities_name ON public.marketplace_cities USING gin(name gin_trgm_ops);

-- Enable RLS
ALTER TABLE public.marketplace_cities ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Public can view active cities with stores"
ON public.marketplace_cities
FOR SELECT
USING (is_active = true AND stores_count > 0);

CREATE POLICY "Admins can manage all cities"
ON public.marketplace_cities
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Function to generate city slug
CREATE OR REPLACE FUNCTION public.generate_city_slug(city_name TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  slug TEXT;
BEGIN
  -- Convert to lowercase
  slug := LOWER(city_name);
  
  -- Remove accents and special characters
  slug := unaccent(slug);
  
  -- Replace spaces with hyphens
  slug := REGEXP_REPLACE(slug, '\s+', '-', 'g');
  
  -- Remove any non-alphanumeric characters except hyphens
  slug := REGEXP_REPLACE(slug, '[^a-z0-9-]', '', 'g');
  
  -- Remove multiple consecutive hyphens
  slug := REGEXP_REPLACE(slug, '-+', '-', 'g');
  
  -- Trim hyphens from start and end
  slug := TRIM(BOTH '-' FROM slug);
  
  RETURN slug;
END;
$$;

-- Enable unaccent extension for slug generation
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Trigger function to sync marketplace cities
CREATE OR REPLACE FUNCTION public.sync_marketplace_city()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  city_slug TEXT;
  old_city_slug TEXT;
BEGIN
  -- Handle INSERT or UPDATE with city
  IF (TG_OP = 'INSERT' OR TG_OP = 'UPDATE') AND NEW.city IS NOT NULL AND NEW.city != '' THEN
    city_slug := generate_city_slug(NEW.city);
    
    -- Insert or update the city
    INSERT INTO marketplace_cities (name, slug)
    VALUES (NEW.city, city_slug)
    ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name;
    
    -- Update stores count
    UPDATE marketplace_cities
    SET stores_count = (
      SELECT COUNT(*)
      FROM stores
      WHERE city = NEW.city
    )
    WHERE slug = city_slug;
  END IF;
  
  -- Handle UPDATE where city changed
  IF TG_OP = 'UPDATE' AND OLD.city IS NOT NULL AND OLD.city != NEW.city THEN
    old_city_slug := generate_city_slug(OLD.city);
    
    -- Update old city count
    UPDATE marketplace_cities
    SET stores_count = (
      SELECT COUNT(*)
      FROM stores
      WHERE city = OLD.city
    )
    WHERE slug = old_city_slug;
  END IF;
  
  -- Handle DELETE
  IF TG_OP = 'DELETE' AND OLD.city IS NOT NULL AND OLD.city != '' THEN
    old_city_slug := generate_city_slug(OLD.city);
    
    -- Update city count
    UPDATE marketplace_cities
    SET stores_count = (
      SELECT COUNT(*)
      FROM stores
      WHERE city = OLD.city
    )
    WHERE slug = old_city_slug;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger on stores table
CREATE TRIGGER sync_city_on_store_change
AFTER INSERT OR UPDATE OR DELETE ON public.stores
FOR EACH ROW
EXECUTE FUNCTION public.sync_marketplace_city();

-- Create trigger for updated_at
CREATE TRIGGER update_marketplace_cities_updated_at
BEFORE UPDATE ON public.marketplace_cities
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Populate existing cities from stores
INSERT INTO marketplace_cities (name, slug, stores_count)
SELECT DISTINCT ON (generate_city_slug(city))
  city,
  generate_city_slug(city),
  (SELECT COUNT(*) FROM stores s WHERE s.city = stores.city)
FROM stores
WHERE city IS NOT NULL AND city != ''
ON CONFLICT (slug) DO NOTHING;