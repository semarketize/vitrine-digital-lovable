
-- 1) Drop public SELECT policies on review tables; public reads go through *_public views
DROP POLICY IF EXISTS "Approved reviews visible via public view" ON public.product_reviews;
DROP POLICY IF EXISTS "Approved store reviews visible via public view" ON public.store_reviews;

-- 2) Hide visitor IP and user agent from store owners (and anon/auth in general).
-- Service role retains full access for backend/admin tooling.
REVOKE SELECT (ip_address, user_agent) ON public.store_analytics FROM anon, authenticated;
