
-- Create per-user read receipts table to replace public read_by jsonb array
CREATE TABLE IF NOT EXISTS public.notification_read_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid NOT NULL REFERENCES public.marketing_notifications(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  read_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (notification_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_notification_read_receipts_user
  ON public.notification_read_receipts(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_read_receipts_notification
  ON public.notification_read_receipts(notification_id);

GRANT SELECT, INSERT ON public.notification_read_receipts TO authenticated;
GRANT ALL ON public.notification_read_receipts TO service_role;

ALTER TABLE public.notification_read_receipts ENABLE ROW LEVEL SECURITY;

-- Each user can only see / create their own read receipt
CREATE POLICY "Users view own read receipts"
  ON public.notification_read_receipts
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own read receipts"
  ON public.notification_read_receipts
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Admins can view all read receipts (for analytics in the admin dashboard)
CREATE POLICY "Admins view all read receipts"
  ON public.notification_read_receipts
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Backfill from the existing read_by jsonb array (best-effort)
INSERT INTO public.notification_read_receipts (notification_id, user_id)
SELECT mn.id, (uid_text)::uuid
FROM public.marketing_notifications mn
CROSS JOIN LATERAL jsonb_array_elements_text(COALESCE(mn.read_by, '[]'::jsonb)) AS uid_text
WHERE uid_text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
ON CONFLICT (notification_id, user_id) DO NOTHING;

-- Drop the leaky column
ALTER TABLE public.marketing_notifications DROP COLUMN IF EXISTS read_by;
