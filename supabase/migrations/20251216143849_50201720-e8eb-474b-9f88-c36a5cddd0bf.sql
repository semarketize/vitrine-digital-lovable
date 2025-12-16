-- Allow public (unauthenticated) users to view marketplace-visible stores
CREATE POLICY "Public can view marketplace stores" 
ON public.stores 
FOR SELECT 
TO public
USING (
  (is_blocked = false OR is_blocked IS NULL) 
  AND (is_marketplace_visible = true OR is_marketplace_visible IS NULL)
);