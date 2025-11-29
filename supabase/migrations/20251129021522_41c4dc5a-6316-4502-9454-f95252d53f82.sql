-- Fix security warning: Add search_path to generate_city_slug function
CREATE OR REPLACE FUNCTION public.generate_city_slug(city_name TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
SECURITY DEFINER
SET search_path = public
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