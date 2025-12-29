-- Create search_history table for storing user search history
CREATE TABLE public.search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id TEXT,
  query TEXT NOT NULL,
  result_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX idx_search_history_user ON public.search_history(user_id, created_at DESC);
CREATE INDEX idx_search_history_session ON public.search_history(session_id, created_at DESC);
CREATE INDEX idx_search_history_query ON public.search_history(query);

-- Enable RLS
ALTER TABLE public.search_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own search history"
ON public.search_history
FOR SELECT
USING (
  (auth.uid() = user_id) OR 
  (user_id IS NULL AND session_id IS NOT NULL)
);

CREATE POLICY "Anyone can insert search history"
ON public.search_history
FOR INSERT
WITH CHECK (
  (auth.uid() = user_id) OR 
  (user_id IS NULL AND session_id IS NOT NULL)
);

CREATE POLICY "Users can delete own search history"
ON public.search_history
FOR DELETE
USING (
  (auth.uid() = user_id) OR 
  (user_id IS NULL AND session_id IS NOT NULL)
);

-- Create the optimized search function
CREATE OR REPLACE FUNCTION public.search_marketplace(
  search_query TEXT,
  city_filter TEXT DEFAULT NULL,
  category_filter UUID DEFAULT NULL,
  min_price NUMERIC DEFAULT NULL,
  max_price NUMERIC DEFAULT NULL,
  min_rating NUMERIC DEFAULT NULL,
  result_limit INTEGER DEFAULT 20,
  result_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  result_type TEXT,
  id UUID,
  name TEXT,
  description TEXT,
  image_url TEXT,
  price NUMERIC,
  original_price NUMERIC,
  rating NUMERIC,
  store_id UUID,
  store_name TEXT,
  store_slug TEXT,
  city TEXT,
  category_name TEXT,
  relevance REAL
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  
  -- Search PRODUCTS
  SELECT 
    'product'::TEXT as result_type,
    p.id,
    p.name,
    p.description,
    (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.order_position LIMIT 1),
    p.current_price as price,
    p.original_price,
    p.rating_average as rating,
    s.id as store_id,
    s.name as store_name,
    s.slug as store_slug,
    s.city,
    pc.name as category_name,
    ts_rank(p.search_vector, plainto_tsquery('portuguese', search_query)) as relevance
  FROM products p
  JOIN stores s ON p.store_id = s.id
  LEFT JOIN product_categories pc ON p.category_id = pc.id
  WHERE 
    p.is_active = true
    AND (s.is_blocked = false OR s.is_blocked IS NULL)
    AND (s.is_marketplace_visible = true OR s.is_marketplace_visible IS NULL)
    AND (
      p.search_vector @@ plainto_tsquery('portuguese', search_query)
      OR p.name ILIKE '%' || search_query || '%'
    )
    AND (city_filter IS NULL OR LOWER(s.city) = LOWER(city_filter))
    AND (category_filter IS NULL OR p.category_id = category_filter)
    AND (min_price IS NULL OR p.current_price >= min_price)
    AND (max_price IS NULL OR p.current_price <= max_price)
    AND (min_rating IS NULL OR COALESCE(p.rating_average, 0) >= min_rating)
  
  UNION ALL
  
  -- Search STORES
  SELECT 
    'store'::TEXT as result_type,
    s.id,
    s.name,
    s.description,
    s.logo_url as image_url,
    NULL::NUMERIC as price,
    NULL::NUMERIC as original_price,
    s.store_rating_average as rating,
    s.id as store_id,
    s.name as store_name,
    s.slug as store_slug,
    s.city,
    s.business_segment as category_name,
    CASE 
      WHEN LOWER(s.name) = LOWER(search_query) THEN 2.0
      WHEN LOWER(s.name) LIKE LOWER(search_query) || '%' THEN 1.5
      ELSE 1.0
    END::REAL as relevance
  FROM stores s
  WHERE 
    (s.is_blocked = false OR s.is_blocked IS NULL)
    AND (s.is_marketplace_visible = true OR s.is_marketplace_visible IS NULL)
    AND (
      s.name ILIKE '%' || search_query || '%'
      OR s.description ILIKE '%' || search_query || '%'
      OR s.business_segment ILIKE '%' || search_query || '%'
    )
    AND (city_filter IS NULL OR LOWER(s.city) = LOWER(city_filter))
  
  ORDER BY relevance DESC, rating DESC NULLS LAST
  LIMIT result_limit
  OFFSET result_offset;
END;
$$;