-- =====================================================
-- MARKETPLACE DESACOPLADO: Estrutura Independente
-- Permite usuários do plano Básico terem presença no marketplace
-- sem precisar de uma store completa
-- =====================================================

-- 1. Tabela principal de perfis do marketplace
CREATE TABLE public.marketplace_business_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  store_id uuid REFERENCES public.stores(id) ON DELETE SET NULL, -- Link opcional para lojas completas
  
  -- Dados básicos do negócio
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  city text NOT NULL,
  state text,
  whatsapp text,
  logo_url text,
  banner_url text,
  
  -- Tipo de negócio
  business_type text NOT NULL DEFAULT 'product', -- 'product', 'service', 'both'
  business_segment text,
  
  -- Configurações
  business_hours jsonb DEFAULT '{}',
  social_links jsonb DEFAULT '{}',
  
  -- Display options
  show_offers boolean DEFAULT true,
  show_coupons boolean DEFAULT true,
  show_reviews boolean DEFAULT true,
  show_business_hours boolean DEFAULT true,
  
  -- CTA Button
  cta_button_label text DEFAULT 'Fale Conosco',
  cta_button_url text,
  show_cta_button boolean DEFAULT true,
  
  -- Status
  is_published boolean DEFAULT false,
  is_verified boolean DEFAULT false,
  
  -- Ratings (calculados via trigger)
  rating_average numeric DEFAULT 0,
  rating_count integer DEFAULT 0,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Índices para performance
CREATE INDEX idx_marketplace_business_profiles_user ON public.marketplace_business_profiles(user_id);
CREATE INDEX idx_marketplace_business_profiles_city ON public.marketplace_business_profiles(city);
CREATE INDEX idx_marketplace_business_profiles_segment ON public.marketplace_business_profiles(business_segment);
CREATE INDEX idx_marketplace_business_profiles_published ON public.marketplace_business_profiles(is_published) WHERE is_published = true;

-- RLS
ALTER TABLE public.marketplace_business_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own marketplace profile"
ON public.marketplace_business_profiles FOR ALL
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all marketplace profiles"
ON public.marketplace_business_profiles FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Public can view published profiles"
ON public.marketplace_business_profiles FOR SELECT
USING (is_published = true);

-- =====================================================
-- 2. Tabela de itens do marketplace (produtos/serviços)
-- =====================================================

CREATE TABLE public.marketplace_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.marketplace_business_profiles(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL, -- Link opcional para produtos da store
  
  -- Dados do item
  name text NOT NULL,
  description text,
  item_type text NOT NULL DEFAULT 'product', -- 'product' ou 'service'
  
  -- Preços
  current_price numeric NOT NULL DEFAULT 0,
  original_price numeric,
  is_promotion boolean DEFAULT false,
  promotion_start_date timestamptz,
  promotion_end_date timestamptz,
  
  -- Imagens (até 5)
  images jsonb DEFAULT '[]',
  
  -- Categorias/Tags
  category text,
  tags text[],
  
  -- Status
  is_active boolean DEFAULT true,
  order_position integer DEFAULT 0,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Índices
CREATE INDEX idx_marketplace_items_profile ON public.marketplace_items(profile_id);
CREATE INDEX idx_marketplace_items_type ON public.marketplace_items(item_type);
CREATE INDEX idx_marketplace_items_promotion ON public.marketplace_items(is_promotion) WHERE is_promotion = true;
CREATE INDEX idx_marketplace_items_active ON public.marketplace_items(is_active) WHERE is_active = true;

-- RLS
ALTER TABLE public.marketplace_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profile owners manage own items"
ON public.marketplace_items FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.marketplace_business_profiles mbp
  WHERE mbp.id = marketplace_items.profile_id AND mbp.user_id = auth.uid()
));

CREATE POLICY "Admins can manage all items"
ON public.marketplace_items FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Public can view active items of published profiles"
ON public.marketplace_items FOR SELECT
USING (
  is_active = true 
  AND EXISTS (
    SELECT 1 FROM public.marketplace_business_profiles mbp
    WHERE mbp.id = marketplace_items.profile_id AND mbp.is_published = true
  )
);

-- =====================================================
-- 3. Tabela de cupons do marketplace
-- =====================================================

CREATE TABLE public.marketplace_coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.marketplace_business_profiles(id) ON DELETE CASCADE,
  coupon_id uuid REFERENCES public.discount_coupons(id) ON DELETE SET NULL, -- Link opcional
  
  code text NOT NULL,
  description text,
  discount_type text NOT NULL DEFAULT 'percentage', -- 'percentage', 'fixed'
  discount_value numeric NOT NULL,
  
  min_order_value numeric,
  max_uses integer,
  used_count integer DEFAULT 0,
  
  start_date timestamptz,
  end_date timestamptz,
  is_active boolean DEFAULT true,
  
  created_at timestamptz DEFAULT now()
);

-- Índices
CREATE INDEX idx_marketplace_coupons_profile ON public.marketplace_coupons(profile_id);
CREATE INDEX idx_marketplace_coupons_active ON public.marketplace_coupons(is_active) WHERE is_active = true;

-- RLS
ALTER TABLE public.marketplace_coupons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profile owners manage own coupons"
ON public.marketplace_coupons FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.marketplace_business_profiles mbp
  WHERE mbp.id = marketplace_coupons.profile_id AND mbp.user_id = auth.uid()
));

CREATE POLICY "Admins can manage all coupons"
ON public.marketplace_coupons FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Public can view active coupons of published profiles"
ON public.marketplace_coupons FOR SELECT
USING (
  is_active = true 
  AND (start_date IS NULL OR start_date <= now())
  AND (end_date IS NULL OR end_date >= now())
  AND (max_uses IS NULL OR used_count < max_uses)
  AND EXISTS (
    SELECT 1 FROM public.marketplace_business_profiles mbp
    WHERE mbp.id = marketplace_coupons.profile_id AND mbp.is_published = true
  )
);

-- =====================================================
-- 4. Tabela de destaques do marketplace (já existe marketplace_highlights)
-- Vamos adicionar uma coluna profile_id para suportar ambos os cenários
-- =====================================================

ALTER TABLE public.marketplace_highlights 
ADD COLUMN IF NOT EXISTS profile_id uuid REFERENCES public.marketplace_business_profiles(id) ON DELETE CASCADE;

-- Atualizar política para suportar profile_id
DROP POLICY IF EXISTS "Store owners manage own highlights" ON public.marketplace_highlights;

CREATE POLICY "Owners manage own highlights"
ON public.marketplace_highlights FOR ALL
USING (
  (EXISTS (
    SELECT 1 FROM stores
    WHERE stores.id = marketplace_highlights.store_id AND stores.user_id = auth.uid()
  ))
  OR
  (EXISTS (
    SELECT 1 FROM marketplace_business_profiles mbp
    WHERE mbp.id = marketplace_highlights.profile_id AND mbp.user_id = auth.uid()
  ))
);

-- =====================================================
-- 5. Trigger para atualizar updated_at
-- =====================================================

CREATE TRIGGER update_marketplace_business_profiles_updated_at
BEFORE UPDATE ON public.marketplace_business_profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_marketplace_items_updated_at
BEFORE UPDATE ON public.marketplace_items
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- =====================================================
-- 6. Função para gerar slug único
-- =====================================================

CREATE OR REPLACE FUNCTION public.generate_marketplace_slug(business_name text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'extensions'
AS $$
DECLARE
  base_slug TEXT;
  final_slug TEXT;
  counter INTEGER := 0;
BEGIN
  -- Gerar slug base
  base_slug := LOWER(unaccent(business_name));
  base_slug := REGEXP_REPLACE(base_slug, '\s+', '-', 'g');
  base_slug := REGEXP_REPLACE(base_slug, '[^a-z0-9-]', '', 'g');
  base_slug := REGEXP_REPLACE(base_slug, '-+', '-', 'g');
  base_slug := TRIM(BOTH '-' FROM base_slug);
  
  final_slug := base_slug;
  
  -- Verificar unicidade e adicionar sufixo se necessário
  WHILE EXISTS (SELECT 1 FROM marketplace_business_profiles WHERE slug = final_slug) LOOP
    counter := counter + 1;
    final_slug := base_slug || '-' || counter;
  END LOOP;
  
  RETURN final_slug;
END;
$$;