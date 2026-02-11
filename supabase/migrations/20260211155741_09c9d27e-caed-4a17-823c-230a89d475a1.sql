
-- Fix abandoned_carts: restrict SELECT/DELETE policies to authenticated role only
-- Drop and recreate with explicit TO authenticated

DROP POLICY IF EXISTS "Admins can view all abandoned carts" ON public.abandoned_carts;
DROP POLICY IF EXISTS "Store owners view own abandoned carts" ON public.abandoned_carts;
DROP POLICY IF EXISTS "Store owners update own abandoned carts" ON public.abandoned_carts;
DROP POLICY IF EXISTS "Store owners delete own abandoned carts" ON public.abandoned_carts;

-- Recreate with TO authenticated
CREATE POLICY "Admins can view all abandoned carts"
ON public.abandoned_carts
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Store owners view own abandoned carts"
ON public.abandoned_carts
FOR SELECT
TO authenticated
USING (EXISTS (
  SELECT 1 FROM stores
  WHERE stores.id = abandoned_carts.store_id
  AND stores.user_id = auth.uid()
));

CREATE POLICY "Store owners update own abandoned carts"
ON public.abandoned_carts
FOR UPDATE
TO authenticated
USING (EXISTS (
  SELECT 1 FROM stores
  WHERE stores.id = abandoned_carts.store_id
  AND stores.user_id = auth.uid()
));

CREATE POLICY "Store owners delete own abandoned carts"
ON public.abandoned_carts
FOR DELETE
TO authenticated
USING (EXISTS (
  SELECT 1 FROM stores
  WHERE stores.id = abandoned_carts.store_id
  AND stores.user_id = auth.uid()
));

-- Also tighten store_analytics SELECT policies to authenticated
DROP POLICY IF EXISTS "Admins can view all analytics" ON public.store_analytics;
DROP POLICY IF EXISTS "Store owners view own analytics" ON public.store_analytics;

CREATE POLICY "Admins can view all analytics"
ON public.store_analytics
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Store owners view own analytics"
ON public.store_analytics
FOR SELECT
TO authenticated
USING (EXISTS (
  SELECT 1 FROM stores
  WHERE stores.id = store_analytics.store_id
  AND stores.user_id = auth.uid()
));
