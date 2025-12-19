-- Criar tabela para banners em destaque do marketplace
CREATE TABLE public.marketplace_featured_banners (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  image_url TEXT NOT NULL,
  link_url TEXT,
  start_date TIMESTAMP WITH TIME ZONE,
  end_date TIMESTAMP WITH TIME ZONE,
  has_date_range BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.marketplace_featured_banners ENABLE ROW LEVEL SECURITY;

-- Política de leitura pública (banners ativos)
CREATE POLICY "Anyone can view active featured banners"
ON public.marketplace_featured_banners
FOR SELECT
USING (
  is_active = true AND
  (
    has_date_range = false OR
    (NOW() >= COALESCE(start_date, NOW()) AND NOW() <= COALESCE(end_date, NOW() + INTERVAL '100 years'))
  )
);

-- Política para super admins gerenciarem
CREATE POLICY "Super admins can manage featured banners"
ON public.marketplace_featured_banners
FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Trigger para atualizar updated_at
CREATE TRIGGER update_marketplace_featured_banners_updated_at
BEFORE UPDATE ON public.marketplace_featured_banners
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();