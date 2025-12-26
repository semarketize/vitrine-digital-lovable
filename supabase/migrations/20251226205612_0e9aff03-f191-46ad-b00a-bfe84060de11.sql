-- Add latitude and longitude columns to stores table
ALTER TABLE public.stores 
ADD COLUMN IF NOT EXISTS latitude DECIMAL(10, 8),
ADD COLUMN IF NOT EXISTS longitude DECIMAL(11, 8);

-- Create index for efficient coordinate-based queries
CREATE INDEX IF NOT EXISTS idx_stores_coordinates 
ON public.stores(latitude, longitude) 
WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

-- Create Haversine distance function for calculating distance in km
CREATE OR REPLACE FUNCTION public.calculate_distance_km(
  lat1 DECIMAL, 
  lng1 DECIMAL,
  lat2 DECIMAL, 
  lng2 DECIMAL
) RETURNS DECIMAL
LANGUAGE plpgsql
IMMUTABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r DECIMAL := 6371; -- Earth radius in km
  dlat DECIMAL;
  dlng DECIMAL;
  a DECIMAL;
  c DECIMAL;
BEGIN
  -- Handle NULL values
  IF lat1 IS NULL OR lng1 IS NULL OR lat2 IS NULL OR lng2 IS NULL THEN
    RETURN NULL;
  END IF;

  -- Convert degrees to radians
  dlat := radians(lat2 - lat1);
  dlng := radians(lng2 - lng1);
  
  -- Haversine formula
  a := sin(dlat / 2) * sin(dlat / 2) + 
       cos(radians(lat1)) * cos(radians(lat2)) * 
       sin(dlng / 2) * sin(dlng / 2);
  c := 2 * atan2(sqrt(a), sqrt(1 - a));
  
  RETURN ROUND((r * c)::DECIMAL, 2);
END;
$$;