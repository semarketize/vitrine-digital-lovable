-- Drop existing restrictive policy
DROP POLICY IF EXISTS "Rate limited cart insert" ON abandoned_carts;

-- Create simpler policy for INSERT that works with anonymous users
CREATE POLICY "Allow cart insert with valid store" ON abandoned_carts
  FOR INSERT
  WITH CHECK (
    session_id IS NOT NULL AND 
    store_id IS NOT NULL AND
    store_id IN (SELECT id FROM stores WHERE is_blocked = false OR is_blocked IS NULL)
  );