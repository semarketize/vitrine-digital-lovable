
-- VULN-1: Revogar acesso de anon às colunas sensíveis de stores (preserva queries existentes nas demais)
REVOKE SELECT (cnpj, blocked_reason, blocked_at, blocked_by, facebook_pixel_id, google_tag_manager_id, contact_email, phone)
  ON public.stores FROM anon;

-- VULN-2: Remover SELECT público em stock_reservations
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename='stock_reservations' AND cmd='SELECT' LOOP
    EXECUTE format('DROP POLICY %I ON public.stock_reservations', p.policyname);
  END LOOP;
END $$;

CREATE POLICY "Store owners can view their stock reservations"
ON public.stock_reservations FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.stores s WHERE s.id = store_id AND s.user_id = auth.uid()));

-- VULN-4: user_notifications INSERT apenas pelo próprio usuário (triggers SECURITY DEFINER bypassam RLS)
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename='user_notifications' AND cmd='INSERT' LOOP
    EXECUTE format('DROP POLICY %I ON public.user_notifications', p.policyname);
  END LOOP;
END $$;

CREATE POLICY "Users can insert their own notifications"
ON public.user_notifications FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

-- VULN-5: customer_favorites SELECT só pelo dono + view pública agregada
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename='customer_favorites' AND cmd='SELECT' LOOP
    EXECUTE format('DROP POLICY %I ON public.customer_favorites', p.policyname);
  END LOOP;
END $$;

CREATE POLICY "Customers can view own favorites"
ON public.customer_favorites FOR SELECT TO authenticated
USING (auth.uid() = customer_id);

CREATE OR REPLACE VIEW public.product_favorites_count WITH (security_invoker = on) AS
SELECT product_id, COUNT(*)::int AS favorites_count
FROM public.customer_favorites
WHERE product_id IS NOT NULL
GROUP BY product_id;

GRANT SELECT ON public.product_favorites_count TO anon, authenticated;

-- VULN-7: coupon_usage_history — remover INSERT público (trigger SECURITY DEFINER continua funcionando)
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename='coupon_usage_history' AND cmd='INSERT' LOOP
    EXECUTE format('DROP POLICY %I ON public.coupon_usage_history', p.policyname);
  END LOOP;
END $$;

-- VULN-8: search_history DELETE só pelo dono autenticado
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename='search_history' AND cmd='DELETE' LOOP
    EXECUTE format('DROP POLICY %I ON public.search_history', p.policyname);
  END LOOP;
END $$;

CREATE POLICY "Users can delete own search history"
ON public.search_history FOR DELETE TO authenticated
USING (auth.uid() = user_id);
