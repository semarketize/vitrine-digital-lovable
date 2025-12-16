-- Update store_analytics to allow marketplace event types
ALTER TABLE public.store_analytics DROP CONSTRAINT IF EXISTS store_analytics_event_type_check;

ALTER TABLE public.store_analytics ADD CONSTRAINT store_analytics_event_type_check 
CHECK (event_type IN ('page_view', 'product_view', 'add_to_cart', 'order', 'marketplace_view', 'link_click_whatsapp', 'link_click_instagram', 'link_click_facebook', 'link_click_tiktok', 'link_click_website', 'link_click_maps', 'highlight_click'));

-- Allow public inserts for marketplace analytics (anonymous tracking)
DROP POLICY IF EXISTS "Store owners insert own analytics" ON public.store_analytics;
DROP POLICY IF EXISTS "Public can insert analytics" ON public.store_analytics;

CREATE POLICY "Public can insert analytics" ON public.store_analytics 
FOR INSERT WITH CHECK (true);

-- Create index for efficient analytics queries
CREATE INDEX IF NOT EXISTS idx_store_analytics_store_event ON public.store_analytics(store_id, event_type, created_at DESC);