
-- Helper to safely return reviewer display name without exposing customer table broadly
CREATE OR REPLACE FUNCTION public.get_customer_display_name(_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT name FROM public.customers WHERE id = _id
$$;

GRANT EXECUTE ON FUNCTION public.get_customer_display_name(uuid) TO anon, authenticated;

-- Drop public-facing SELECT policies that exposed customer_id
DROP POLICY IF EXISTS "Public can view approved reviews" ON public.product_reviews;
DROP POLICY IF EXISTS "Public can view approved reviews" ON public.store_reviews;

-- Authenticated reviewers can read their own rows (needed by "already reviewed" check)
CREATE POLICY "Customers can view own product reviews"
ON public.product_reviews
FOR SELECT
TO authenticated
USING (auth.uid() = customer_id);

CREATE POLICY "Customers can view own store reviews"
ON public.store_reviews
FOR SELECT
TO authenticated
USING (auth.uid() = customer_id);

-- Public-safe views that omit customer_id, expose only display name
CREATE OR REPLACE VIEW public.product_reviews_public
WITH (security_invoker = on) AS
SELECT
  pr.id,
  pr.product_id,
  pr.rating,
  pr.comment,
  pr.is_verified_purchase,
  pr.is_approved,
  pr.created_at,
  pr.store_response,
  pr.response_at,
  public.get_customer_display_name(pr.customer_id) AS customer_name
FROM public.product_reviews pr
WHERE pr.is_approved = true;

CREATE OR REPLACE VIEW public.store_reviews_public
WITH (security_invoker = on) AS
SELECT
  sr.id,
  sr.store_id,
  sr.rating,
  sr.comment,
  sr.is_approved,
  sr.created_at,
  sr.store_response,
  sr.response_at,
  public.get_customer_display_name(sr.customer_id) AS customer_name
FROM public.store_reviews sr
WHERE sr.is_approved = true;

-- Allow public read of the sanitized views
GRANT SELECT ON public.product_reviews_public TO anon, authenticated;
GRANT SELECT ON public.store_reviews_public TO anon, authenticated;

-- Base tables: views run with security_invoker so they need a policy that
-- allows the role to see the approved rows when querying via the view.
CREATE POLICY "Approved reviews visible via public view"
ON public.product_reviews
FOR SELECT
TO anon, authenticated
USING (is_approved = true);

CREATE POLICY "Approved store reviews visible via public view"
ON public.store_reviews
FOR SELECT
TO anon, authenticated
USING (is_approved = true);

-- But restrict direct table reads from anon by revoking column access to customer_id
REVOKE SELECT (customer_id) ON public.product_reviews FROM anon;
REVOKE SELECT (customer_id) ON public.store_reviews FROM anon;
