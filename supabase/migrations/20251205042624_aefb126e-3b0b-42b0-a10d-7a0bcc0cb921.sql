-- Fix sync_marketplace_city function to include extensions schema in search_path
-- This ensures unaccent() can be found when called via generate_city_slug()
CREATE OR REPLACE FUNCTION public.sync_marketplace_city()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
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