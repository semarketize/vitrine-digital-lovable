-- Create table to store old slugs for redirects
CREATE TABLE public.store_slug_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  old_slug TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create index for fast lookups
CREATE INDEX idx_store_slug_history_old_slug ON public.store_slug_history(old_slug);

-- Enable RLS
ALTER TABLE public.store_slug_history ENABLE ROW LEVEL SECURITY;

-- Public can view slug history (needed for redirects to work)
CREATE POLICY "Public can view slug history"
ON public.store_slug_history
FOR SELECT
USING (true);

-- Store owners can manage their own slug history
CREATE POLICY "Store owners manage own slug history"
ON public.store_slug_history
FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.stores 
  WHERE stores.id = store_slug_history.store_id 
  AND stores.user_id = auth.uid()
));

-- Admins can manage all slug history
CREATE POLICY "Admins can manage all slug history"
ON public.store_slug_history
FOR ALL
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Create function to automatically save old slug when it changes
CREATE OR REPLACE FUNCTION public.save_old_slug()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only save if slug actually changed and old slug exists
  IF OLD.slug IS DISTINCT FROM NEW.slug AND OLD.slug IS NOT NULL THEN
    INSERT INTO public.store_slug_history (store_id, old_slug)
    VALUES (OLD.id, OLD.slug);
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger to call function before update
CREATE TRIGGER trigger_save_old_slug
BEFORE UPDATE ON public.stores
FOR EACH ROW
EXECUTE FUNCTION public.save_old_slug();