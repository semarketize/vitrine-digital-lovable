-- =====================================================
-- SECURITY FIX: Remove anonymous access to stores table
-- This prevents exposure of sensitive business contact information
-- =====================================================

-- Drop the anonymous policy that exposes all store data including
-- whatsapp, contact_email, cnpj, and full addresses to anonymous users
DROP POLICY IF EXISTS "Anon users can view non-blocked stores for marketplace" ON public.stores;

-- The existing policies remain:
-- 1. "Authenticated users can view non-blocked stores" - for logged-in users
-- 2. "Users can view own store" - for store owners
-- 3. "Admins can view all stores" - for platform admins
-- 4. "Users can insert own store" - for creating stores
-- 5. "Users can update own store" - for updating stores

-- Application code should use stores_public view for marketplace listings
-- which exposes only safe, public-facing fields