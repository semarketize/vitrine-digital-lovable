
-- 1) user_subscriptions: remove self INSERT/UPDATE
DROP POLICY IF EXISTS "Users can insert own subscription" ON public.user_subscriptions;
DROP POLICY IF EXISTS "Users can update own subscription" ON public.user_subscriptions;

-- 2) abandoned_carts: remove public UPDATE
DROP POLICY IF EXISTS "Sessions can update matching carts" ON public.abandoned_carts;

-- 3) stock_reservations: remove public UPDATE (use SECURITY DEFINER RPCs)
DROP POLICY IF EXISTS "Public can update own reservations by session" ON public.stock_reservations;

-- 4) stores: revoke sensitive columns from anon
REVOKE SELECT (cnpj, latitude, longitude, blocked_reason, blocked_by, blocked_at)
  ON public.stores FROM anon;

-- 5) discount_coupons: tighten public visibility
DROP POLICY IF EXISTS "Public can view active coupons" ON public.discount_coupons;
CREATE POLICY "Public can view active visible coupons"
  ON public.discount_coupons
  FOR SELECT
  USING (
    is_active = true
    AND (valid_until IS NULL OR valid_until >= now())
    AND (COALESCE(show_on_store, false) = true OR COALESCE(show_on_marketplace, false) = true)
  );
