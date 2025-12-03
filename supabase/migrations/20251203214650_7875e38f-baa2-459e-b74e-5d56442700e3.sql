-- Add blocking columns to stores table
ALTER TABLE public.stores 
ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS blocked_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS blocked_reason TEXT,
ADD COLUMN IF NOT EXISTS blocked_by UUID;

-- Update RLS policy: Public can only view non-blocked stores
DROP POLICY IF EXISTS "Public can view stores" ON public.stores;
CREATE POLICY "Public can view stores" ON public.stores
FOR SELECT USING (
  (is_blocked = false OR is_blocked IS NULL)
  OR auth.uid() = user_id
  OR has_role(auth.uid(), 'admin'::app_role)
);

-- Update products policy: Public can only view products from non-blocked stores
DROP POLICY IF EXISTS "Public can view active products" ON public.products;
CREATE POLICY "Public can view active products" ON public.products
FOR SELECT USING (
  is_active = true 
  AND EXISTS (
    SELECT 1 FROM public.stores 
    WHERE stores.id = products.store_id 
    AND (stores.is_blocked = false OR stores.is_blocked IS NULL)
  )
);