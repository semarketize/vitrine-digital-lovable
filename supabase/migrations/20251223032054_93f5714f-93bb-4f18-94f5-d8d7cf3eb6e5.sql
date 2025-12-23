-- =========================================================
-- FASE 1: Tabela de relacionamento N:N produto-categorias
-- =========================================================

-- Criar tabela de relacionamento produto-categorias
CREATE TABLE IF NOT EXISTS public.product_category_relations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES product_categories(id) ON DELETE CASCADE,
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(product_id, category_id)
);

-- Enable RLS
ALTER TABLE public.product_category_relations ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Public can view product categories"
  ON public.product_category_relations
  FOR SELECT
  USING (true);

CREATE POLICY "Store owners manage product categories"
  ON public.product_category_relations
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM products p
      JOIN stores s ON p.store_id = s.id
      WHERE p.id = product_category_relations.product_id
      AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all product categories"
  ON public.product_category_relations
  FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

-- =========================================================
-- FASE 2: Novo modelo de variações com configurações avançadas
-- =========================================================

-- Adicionar coluna variant_settings para configurações avançadas de variações
-- Estrutura: [{ name, values, is_required, allow_multiple, is_addon, price_type, prices_per_value: {value: price} }]
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS variant_settings JSONB DEFAULT '[]'::jsonb;

-- Comentário explicativo
COMMENT ON COLUMN public.products.variant_settings IS 'Configurações avançadas de variações: [{name, values, is_required, allow_multiple, is_addon, price_type, prices_per_value}]';

-- =========================================================
-- Migrar dados existentes de category_id para nova tabela
-- =========================================================

-- Inserir relações existentes (category_id) como categoria primária
INSERT INTO public.product_category_relations (product_id, category_id, is_primary)
SELECT id, category_id, true
FROM public.products
WHERE category_id IS NOT NULL
ON CONFLICT (product_id, category_id) DO NOTHING;