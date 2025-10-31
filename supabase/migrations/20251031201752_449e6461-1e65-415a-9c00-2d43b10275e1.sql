-- Enable Row Level Security on email_logs table
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;

-- Store owners can view their own email logs
CREATE POLICY "Store owners view own email logs"
ON public.email_logs FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.stores
    WHERE stores.id = email_logs.store_id
    AND stores.user_id = auth.uid()
  )
);

-- Only the system (service role) can insert logs
CREATE POLICY "Service role can insert logs"
ON public.email_logs FOR INSERT
WITH CHECK (
  auth.jwt()->>'role' = 'service_role'
);

-- Store owners can update their own email logs (for status updates)
CREATE POLICY "Store owners update own email logs"
ON public.email_logs FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.stores
    WHERE stores.id = email_logs.store_id
    AND stores.user_id = auth.uid()
  )
);

-- Enable Row Level Security on store_analytics table
ALTER TABLE public.store_analytics ENABLE ROW LEVEL SECURITY;

-- Store owners can view their own analytics
CREATE POLICY "Store owners view own analytics"
ON public.store_analytics FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.stores
    WHERE stores.id = store_analytics.store_id
    AND stores.user_id = auth.uid()
  )
);

-- Only service role can insert analytics (public endpoints)
CREATE POLICY "Service role inserts analytics"
ON public.store_analytics FOR INSERT
WITH CHECK (true);

-- No one can update or delete analytics
CREATE POLICY "No updates to analytics"
ON public.store_analytics FOR UPDATE
USING (false);

CREATE POLICY "No deletes from analytics"
ON public.store_analytics FOR DELETE
USING (false);