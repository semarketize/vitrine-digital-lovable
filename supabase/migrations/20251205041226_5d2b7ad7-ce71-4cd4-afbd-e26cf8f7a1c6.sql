-- Fix store_analytics INSERT policy to restrict to store owners only
DROP POLICY IF EXISTS "Service role inserts analytics" ON public.store_analytics;

CREATE POLICY "Store owners insert own analytics" ON public.store_analytics 
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM stores 
    WHERE stores.id = store_analytics.store_id 
    AND stores.user_id = auth.uid()
  )
);