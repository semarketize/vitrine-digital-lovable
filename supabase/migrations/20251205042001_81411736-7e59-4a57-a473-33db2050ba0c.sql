-- Fix generate_city_slug function to include extensions schema in search_path
-- This resolves the "function unaccent(text) does not exist" error
CREATE OR REPLACE FUNCTION public.generate_city_slug(city_name text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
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