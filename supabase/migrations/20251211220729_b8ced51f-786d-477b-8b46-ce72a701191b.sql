-- =====================================================
-- SECURITY FIX: Restrict authenticated users from seeing all store data
-- Only allow store owners and admins to see full store details
-- Public marketplace data should use stores_public view
-- =====================================================

-- Drop the overly permissive policy that exposes sensitive data
DROP POLICY IF EXISTS "Authenticated users can view non-blocked stores" ON public.stores;

-- Create a more restrictive policy - users can only see:
-- 1. Their own stores (full access)
-- 2. Admins can see all stores
-- Marketplace browsing should use stores_public view
CREATE POLICY "Authenticated users can view own stores or as admin"
ON public.stores FOR SELECT
TO authenticated
USING (
  (auth.uid() = user_id) OR 
  has_role(auth.uid(), 'admin'::app_role)
);

-- Note: The existing policies remain:
-- 1. "Users can view own store" - redundant but safe
-- 2. "Admins can view all stores" - for platform admins
-- 3. "Users can insert own store" - for creating stores
-- 4. "Users can update own store" - for updating stores