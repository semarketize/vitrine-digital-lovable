-- Create marketplace_categories table
CREATE TABLE public.marketplace_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  label TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  icon TEXT NOT NULL DEFAULT 'Store',
  color TEXT NOT NULL DEFAULT '#3b82f6',
  description TEXT,
  order_position INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  show_in_carousel BOOLEAN DEFAULT true,
  stores_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.marketplace_categories ENABLE ROW LEVEL SECURITY;

-- Public can view active categories
CREATE POLICY "Public can view active categories"
ON public.marketplace_categories
FOR SELECT
USING (is_active = true);

-- Admins can manage all categories
CREATE POLICY "Admins can manage all categories"
ON public.marketplace_categories
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Seed initial categories from current hardcoded values
INSERT INTO public.marketplace_categories (name, label, slug, icon, color, order_position) VALUES
  ('all', 'Todos', 'todos', 'LayoutGrid', '#64748b', 0),
  ('Restaurante', 'Restaurantes', 'restaurantes', 'Utensils', '#f97316', 1),
  ('Mercado', 'Mercados', 'mercados', 'ShoppingCart', '#10b981', 2),
  ('Moda', 'Moda', 'moda', 'Shirt', '#ec4899', 3),
  ('Beleza', 'Beleza', 'beleza', 'Sparkles', '#a855f7', 4),
  ('Serviços', 'Serviços', 'servicos', 'Wrench', '#3b82f6', 5),
  ('Farmácia', 'Farmácia', 'farmacia', 'Pill', '#ef4444', 6),
  ('Fitness', 'Fitness', 'fitness', 'Dumbbell', '#f59e0b', 7),
  ('Pet', 'Pet Shop', 'pet', 'PawPrint', '#14b8a6', 8),
  ('Presentes', 'Presentes', 'presentes', 'Gift', '#f43f5e', 9),
  ('Livraria', 'Livraria', 'livraria', 'BookOpen', '#6366f1', 10),
  ('Automotivo', 'Automotivo', 'automotivo', 'Car', '#52525b', 11),
  ('Casa', 'Casa & Decoração', 'casa', 'Home', '#06b6d4', 12);

-- Create trigger function to sync stores_count
CREATE OR REPLACE FUNCTION public.sync_category_stores_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update new category count
  IF NEW.business_segment IS NOT NULL THEN
    UPDATE marketplace_categories
    SET stores_count = (
      SELECT COUNT(*) FROM stores 
      WHERE business_segment = NEW.business_segment 
      AND (is_blocked = false OR is_blocked IS NULL)
    )
    WHERE name = NEW.business_segment;
  END IF;
  
  -- Update old category count on UPDATE
  IF TG_OP = 'UPDATE' AND OLD.business_segment IS DISTINCT FROM NEW.business_segment THEN
    IF OLD.business_segment IS NOT NULL THEN
      UPDATE marketplace_categories
      SET stores_count = (
        SELECT COUNT(*) FROM stores 
        WHERE business_segment = OLD.business_segment 
        AND (is_blocked = false OR is_blocked IS NULL)
      )
      WHERE name = OLD.business_segment;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger on stores table
CREATE TRIGGER sync_stores_category_count
AFTER INSERT OR UPDATE OF business_segment, is_blocked OR DELETE
ON public.stores
FOR EACH ROW
EXECUTE FUNCTION public.sync_category_stores_count();

-- Initialize stores_count for existing stores
UPDATE public.marketplace_categories mc
SET stores_count = (
  SELECT COUNT(*) FROM stores s 
  WHERE s.business_segment = mc.name 
  AND (s.is_blocked = false OR s.is_blocked IS NULL)
)
WHERE mc.name != 'all';

-- Update 'all' category with total stores
UPDATE public.marketplace_categories
SET stores_count = (SELECT COUNT(*) FROM stores WHERE is_blocked = false OR is_blocked IS NULL)
WHERE name = 'all';