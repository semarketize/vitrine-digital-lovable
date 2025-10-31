-- Garantir geração automática de order_number
DO $$
BEGIN
  -- Criar trigger apenas se não existir
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'set_order_number_before_insert'
  ) THEN
    CREATE TRIGGER set_order_number_before_insert
    BEFORE INSERT ON public.orders
    FOR EACH ROW
    EXECUTE FUNCTION public.set_order_number();
  END IF;
END $$;