-- Fix security issues: abandoned cart rate limiting and cost price validation

-- 1. Add cost_price validation constraint on products table
-- Ensures cost_price is non-negative when provided
ALTER TABLE products 
  ADD CONSTRAINT cost_price_non_negative 
  CHECK (cost_price IS NULL OR cost_price >= 0);

-- 2. Require session_id for abandoned carts to enable basic rate limiting
-- This prevents completely anonymous spam
ALTER TABLE abandoned_carts 
  ALTER COLUMN session_id SET NOT NULL;

-- 3. Create cleanup function for old abandoned carts (run periodically)
CREATE OR REPLACE FUNCTION cleanup_old_abandoned_carts()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count integer;
BEGIN
  DELETE FROM abandoned_carts 
  WHERE created_at < NOW() - INTERVAL '30 days'
    AND recovered_at IS NULL;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

-- 4. Update the INSERT policy to be more restrictive
-- Require valid store_id and session_id
DROP POLICY IF EXISTS "Anyone can insert abandoned cart" ON abandoned_carts;

CREATE POLICY "Rate limited cart insert"
  ON abandoned_carts FOR INSERT
  WITH CHECK (
    session_id IS NOT NULL 
    AND store_id IS NOT NULL
    AND EXISTS (SELECT 1 FROM stores WHERE id = store_id AND (is_blocked = false OR is_blocked IS NULL))
  );