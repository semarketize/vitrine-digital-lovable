-- Create featured_stores table for super admin curated featured stores
CREATE TABLE public.featured_stores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  has_date_range BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(store_id)
);

-- Enable RLS
ALTER TABLE public.featured_stores ENABLE ROW LEVEL SECURITY;

-- Admins can manage all featured stores
CREATE POLICY "Admins can manage featured stores"
  ON public.featured_stores
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Public can view active featured stores
CREATE POLICY "Public can view active featured stores"
  ON public.featured_stores
  FOR SELECT
  USING (
    is_active = true 
    AND (start_date IS NULL OR start_date <= now())
    AND (end_date IS NULL OR end_date >= now())
  );

-- Create trigger for updated_at
CREATE TRIGGER update_featured_stores_updated_at
  BEFORE UPDATE ON public.featured_stores
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();