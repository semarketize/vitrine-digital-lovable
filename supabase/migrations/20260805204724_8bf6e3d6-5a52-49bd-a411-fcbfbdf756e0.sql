-- Helper: is a store blocked?
CREATE OR REPLACE FUNCTION public.is_store_blocked(_store_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((SELECT s.is_blocked FROM public.stores s WHERE s.id = _store_id), false)
$$;

REVOKE EXECUTE ON FUNCTION public.is_store_blocked(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_store_blocked(uuid) TO authenticated, anon, service_role;

-- Helper: does the current user own this store AND it's not blocked?
CREATE OR REPLACE FUNCTION public.owns_active_store(_store_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.stores s
    WHERE s.id = _store_id
      AND s.user_id = auth.uid()
      AND COALESCE(s.is_blocked, false) = false
  )
$$;

REVOKE EXECUTE ON FUNCTION public.owns_active_store(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.owns_active_store(uuid) TO authenticated, service_role;

-- 1) No more self-service store creation
DROP POLICY IF EXISTS "Users can insert own store" ON public.stores;

CREATE POLICY "Only admins can create stores"
ON public.stores FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- 2) Blocked stores cannot be edited by their owner
DROP POLICY IF EXISTS "Users can update own store" ON public.stores;

CREATE POLICY "Owners can update own active store"
ON public.stores FOR UPDATE TO authenticated
USING (auth.uid() = user_id AND COALESCE(is_blocked, false) = false)
WITH CHECK (auth.uid() = user_id AND COALESCE(is_blocked, false) = false);

CREATE POLICY "Admins can update any store"
ON public.stores FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- 3) Cascade the block to store-owned resources
DROP POLICY IF EXISTS "Store owners manage products" ON public.products;
CREATE POLICY "Store owners manage products"
ON public.products FOR ALL TO authenticated
USING (public.owns_active_store(store_id) OR public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.owns_active_store(store_id) OR public.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Store owners manage images" ON public.product_images;
CREATE POLICY "Store owners manage images"
ON public.product_images FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_images.product_id AND public.owns_active_store(p.store_id)))
WITH CHECK (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_images.product_id AND public.owns_active_store(p.store_id)));

DROP POLICY IF EXISTS "Store owners manage variants" ON public.product_variants;
CREATE POLICY "Store owners manage variants"
ON public.product_variants FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_variants.product_id AND public.owns_active_store(p.store_id)))
WITH CHECK (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_variants.product_id AND public.owns_active_store(p.store_id)));

DROP POLICY IF EXISTS "Store owners manage coupons" ON public.discount_coupons;
CREATE POLICY "Store owners manage coupons"
ON public.discount_coupons FOR ALL TO authenticated
USING (public.owns_active_store(store_id) OR public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.owns_active_store(store_id) OR public.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Store owners can update their orders" ON public.orders;
CREATE POLICY "Store owners can update their orders"
ON public.orders FOR UPDATE TO authenticated
USING (public.owns_active_store(store_id) OR public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.owns_active_store(store_id) OR public.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Store owners can delete their orders" ON public.orders;
CREATE POLICY "Store owners can delete their orders"
ON public.orders FOR DELETE TO authenticated
USING (public.owns_active_store(store_id) OR public.has_role(auth.uid(), 'admin'::app_role));