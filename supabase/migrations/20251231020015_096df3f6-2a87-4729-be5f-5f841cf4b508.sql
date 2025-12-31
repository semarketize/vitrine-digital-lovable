-- Add columns for store footer customization
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS show_footer boolean DEFAULT true;
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS youtube_url text;
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS payment_methods jsonb DEFAULT '["pix", "money"]'::jsonb;