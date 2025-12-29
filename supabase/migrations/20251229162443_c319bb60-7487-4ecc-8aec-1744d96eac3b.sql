-- Create promotion_banners table
CREATE TABLE public.promotion_banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES public.stores(id) ON DELETE CASCADE NOT NULL,
  title text,
  image_url text NOT NULL,
  destination_type text NOT NULL DEFAULT 'whatsapp',
  destination_url text,
  destination_message text,
  order_position integer DEFAULT 0,
  is_active boolean DEFAULT true,
  start_date timestamptz,
  end_date timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.promotion_banners ENABLE ROW LEVEL SECURITY;

-- Store owners can manage their own banners
CREATE POLICY "Store owners manage promotion banners"
ON public.promotion_banners
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.stores
    WHERE stores.id = promotion_banners.store_id
    AND stores.user_id = auth.uid()
  )
);

-- Admins can manage all banners
CREATE POLICY "Admins can manage all promotion banners"
ON public.promotion_banners
FOR ALL
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Public can view active banners within valid date range
CREATE POLICY "Public can view active promotion banners"
ON public.promotion_banners
FOR SELECT
USING (
  is_active = true
  AND (start_date IS NULL OR start_date <= now())
  AND (end_date IS NULL OR end_date >= now())
);