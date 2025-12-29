-- Tabela para favoritos de clientes (produtos e lojas)
CREATE TABLE public.customer_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE,
  store_id uuid REFERENCES public.stores(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  
  -- Um registro por produto OU loja por cliente
  CONSTRAINT unique_product_favorite UNIQUE(customer_id, product_id),
  CONSTRAINT unique_store_favorite UNIQUE(customer_id, store_id),
  
  -- Deve ter produto OU loja (não ambos, não nenhum)
  CONSTRAINT must_have_target CHECK (
    (product_id IS NOT NULL AND store_id IS NULL) OR 
    (product_id IS NULL AND store_id IS NOT NULL)
  )
);

-- Índices para performance
CREATE INDEX idx_customer_favorites_customer ON public.customer_favorites(customer_id);
CREATE INDEX idx_customer_favorites_product ON public.customer_favorites(product_id) WHERE product_id IS NOT NULL;
CREATE INDEX idx_customer_favorites_store ON public.customer_favorites(store_id) WHERE store_id IS NOT NULL;

-- Enable RLS
ALTER TABLE public.customer_favorites ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can manage own favorites" ON public.customer_favorites
  FOR ALL USING (auth.uid() = customer_id);

CREATE POLICY "Public can view favorite counts" ON public.customer_favorites
  FOR SELECT USING (true);