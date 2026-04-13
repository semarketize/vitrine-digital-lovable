
-- =====================================================
-- Cash Registers table
-- =====================================================
CREATE TABLE public.cash_registers (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  opened_by uuid NOT NULL,
  opened_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  opening_amount numeric NOT NULL DEFAULT 0,
  closing_amount numeric,
  expected_amount numeric,
  difference numeric,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.cash_registers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_registers FORCE ROW LEVEL SECURITY;

CREATE POLICY "Store owners can manage their cash registers"
  ON public.cash_registers FOR ALL
  USING (store_id IN (SELECT id FROM stores WHERE user_id = auth.uid()))
  WITH CHECK (store_id IN (SELECT id FROM stores WHERE user_id = auth.uid()));

CREATE POLICY "Superadmins can view all cash registers"
  ON public.cash_registers FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- Cash Movements table
-- =====================================================
CREATE TABLE public.cash_movements (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cash_register_id uuid NOT NULL REFERENCES public.cash_registers(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('sale', 'withdrawal', 'supply', 'refund')),
  amount numeric NOT NULL,
  payment_method text,
  description text,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid
);

ALTER TABLE public.cash_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_movements FORCE ROW LEVEL SECURITY;

CREATE POLICY "Store owners can manage their cash movements"
  ON public.cash_movements FOR ALL
  USING (store_id IN (SELECT id FROM stores WHERE user_id = auth.uid()))
  WITH CHECK (store_id IN (SELECT id FROM stores WHERE user_id = auth.uid()));

CREATE POLICY "Superadmins can view all cash movements"
  ON public.cash_movements FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- Trigger: auto-create cash movement on new order
-- =====================================================
CREATE OR REPLACE FUNCTION public.auto_cash_movement_on_order()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_register_id uuid;
BEGIN
  -- Find open cash register for this store
  SELECT id INTO v_register_id
  FROM cash_registers
  WHERE store_id = NEW.store_id AND status = 'open'
  ORDER BY opened_at DESC
  LIMIT 1;

  -- If there's an open register, create a sale movement
  IF v_register_id IS NOT NULL THEN
    INSERT INTO cash_movements (cash_register_id, store_id, type, amount, payment_method, order_id, description)
    VALUES (v_register_id, NEW.store_id, 'sale', NEW.total_amount, NEW.payment_method, NEW.id, 'Venda #' || NEW.order_number);
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_auto_cash_movement_on_order
  AFTER INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_cash_movement_on_order();

-- Index for performance
CREATE INDEX idx_cash_registers_store_status ON public.cash_registers(store_id, status);
CREATE INDEX idx_cash_movements_register ON public.cash_movements(cash_register_id);
CREATE INDEX idx_cash_movements_store ON public.cash_movements(store_id);
