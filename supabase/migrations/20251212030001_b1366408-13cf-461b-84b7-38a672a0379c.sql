-- 1. Criar tabela de carrinhos abandonados
CREATE TABLE public.abandoned_carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES stores(id) ON DELETE CASCADE NOT NULL,
  session_id text,
  customer_name text,
  customer_phone text,
  customer_email text,
  cart_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  cart_total numeric NOT NULL DEFAULT 0,
  checkout_step text DEFAULT 'cart_open',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  recovered_at timestamptz,
  order_id uuid REFERENCES orders(id) ON DELETE SET NULL
);

-- 2. Enable RLS
ALTER TABLE public.abandoned_carts ENABLE ROW LEVEL SECURITY;

-- 3. RLS policies
CREATE POLICY "Store owners view own abandoned carts"
  ON public.abandoned_carts FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM stores WHERE stores.id = abandoned_carts.store_id 
    AND stores.user_id = auth.uid()
  ));

CREATE POLICY "Anyone can insert abandoned cart"
  ON public.abandoned_carts FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Store owners update own abandoned carts"
  ON public.abandoned_carts FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM stores WHERE stores.id = abandoned_carts.store_id 
    AND stores.user_id = auth.uid()
  ));

CREATE POLICY "Store owners delete own abandoned carts"
  ON public.abandoned_carts FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM stores WHERE stores.id = abandoned_carts.store_id 
    AND stores.user_id = auth.uid()
  ));

CREATE POLICY "Admins can view all abandoned carts"
  ON public.abandoned_carts FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 4. Índices para performance
CREATE INDEX idx_abandoned_carts_store_id ON public.abandoned_carts(store_id);
CREATE INDEX idx_abandoned_carts_created_at ON public.abandoned_carts(created_at DESC);
CREATE INDEX idx_abandoned_carts_recovered ON public.abandoned_carts(recovered_at) WHERE recovered_at IS NULL;

-- 5. Trigger para updated_at
CREATE TRIGGER update_abandoned_carts_updated_at
  BEFORE UPDATE ON public.abandoned_carts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();