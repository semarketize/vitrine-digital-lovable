-- Fix orders table RLS policies to prevent unauthorized data access
-- Remove the overly permissive ALL policy that allows all operations
DROP POLICY IF EXISTS "Store owners manage orders" ON orders;

-- Create separate, more specific policies for each operation
CREATE POLICY "Store owners can view their orders"
ON orders FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM stores
    WHERE stores.id = orders.store_id
    AND stores.user_id = auth.uid()
  )
);

CREATE POLICY "Store owners can update their orders"
ON orders FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM stores
    WHERE stores.id = orders.store_id
    AND stores.user_id = auth.uid()
  )
);

CREATE POLICY "Store owners can delete their orders"
ON orders FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM stores
    WHERE stores.id = orders.store_id
    AND stores.user_id = auth.uid()
  )
);