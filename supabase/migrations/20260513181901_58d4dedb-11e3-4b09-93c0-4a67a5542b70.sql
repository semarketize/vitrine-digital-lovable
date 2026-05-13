-- 1) Abandoned carts: rate-limit per session + require minimal contact
CREATE OR REPLACE FUNCTION public.validate_abandoned_cart_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count int;
BEGIN
  -- Require at least one real contact channel to limit pure-spam PII writes
  IF (NEW.customer_phone IS NULL OR length(regexp_replace(NEW.customer_phone, '\D', '', 'g')) < 10)
     AND (NEW.customer_email IS NULL OR NEW.customer_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$') THEN
    RAISE EXCEPTION 'Contato inválido para registrar carrinho abandonado';
  END IF;

  -- Cap per session_id to avoid PII flooding
  IF NEW.session_id IS NOT NULL THEN
    SELECT count(*) INTO v_count
    FROM public.abandoned_carts
    WHERE session_id = NEW.session_id
      AND created_at > now() - interval '24 hours';
    IF v_count >= 50 THEN
      RAISE EXCEPTION 'Limite de carrinhos por sessão atingido';
    END IF;
  END IF;

  -- Cap per (store_id, customer_phone) per hour
  IF NEW.customer_phone IS NOT NULL THEN
    SELECT count(*) INTO v_count
    FROM public.abandoned_carts
    WHERE store_id = NEW.store_id
      AND customer_phone = NEW.customer_phone
      AND created_at > now() - interval '1 hour';
    IF v_count >= 20 THEN
      RAISE EXCEPTION 'Limite de carrinhos por contato atingido';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_abandoned_cart_insert_trg ON public.abandoned_carts;
CREATE TRIGGER validate_abandoned_cart_insert_trg
BEFORE INSERT ON public.abandoned_carts
FOR EACH ROW EXECUTE FUNCTION public.validate_abandoned_cart_insert();

-- 2) Stock reservations: enforce minimum entropy on caller-supplied session_id
DROP POLICY IF EXISTS "Public can insert reservations" ON public.stock_reservations;
CREATE POLICY "Public can insert reservations"
ON public.stock_reservations
FOR INSERT
WITH CHECK (
  session_id IS NOT NULL
  AND length(session_id) >= 16
  AND session_id ~ '^[A-Za-z0-9_-]+$'
  AND store_id IS NOT NULL
  AND product_id IS NOT NULL
  AND quantity > 0
  AND EXISTS (
    SELECT 1 FROM public.stores
    WHERE stores.id = stock_reservations.store_id
      AND stores.is_blocked = false
  )
);