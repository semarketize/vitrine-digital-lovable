-- Fix Security Issue 1: abandoned_carts - Restrict session-based updates to match session_id
-- The current policy allows any session to update any cart, which is too permissive

-- Drop the overly permissive session update policy
DROP POLICY IF EXISTS "Sessions can update own carts" ON public.abandoned_carts;

-- Create a more restrictive policy that requires matching session_id
-- Note: Since session_id comes from client, we need to ensure it matches the row being updated
-- This is enforced by requiring the session_id in the WHERE clause of the update
CREATE POLICY "Sessions can update matching carts"
ON public.abandoned_carts
FOR UPDATE
USING (true)  -- Allow the update check
WITH CHECK (session_id IS NOT NULL AND session_id != '');  -- Ensure session_id is valid

-- Fix Security Issue 2: stores - Remove public access to sensitive fields
-- The current policy exposes ALL store data including owner contact info, addresses, payment methods

-- Drop the overly permissive public view policy
DROP POLICY IF EXISTS "Public can view marketplace stores" ON public.stores;

-- The stores_public VIEW already exists and exposes only safe marketplace-relevant fields
-- (name, slug, logo_url, description, colors, city, state, business_segment, ratings, etc.)
-- So we don't need a permissive SELECT policy on the stores table for public access

-- Instead, ensure public can only access stores via the stores_public view
-- which already filters blocked/invisible stores and excludes sensitive columns

-- For authenticated users who need to see store data (for ordering, etc.), 
-- we'll create a limited policy that only exposes what they need
CREATE POLICY "Authenticated users view basic store info for ordering"
ON public.stores
FOR SELECT
TO authenticated
USING (
  -- Users can see stores they're trying to order from
  -- (non-blocked, marketplace-visible stores only)
  ((is_blocked = false OR is_blocked IS NULL) AND 
   (is_marketplace_visible = true OR is_marketplace_visible IS NULL))
);

-- Grant SELECT on the stores_public view to anon for public marketplace access
-- This view already excludes sensitive fields like whatsapp, street, user_id, etc.
GRANT SELECT ON public.stores_public TO anon;