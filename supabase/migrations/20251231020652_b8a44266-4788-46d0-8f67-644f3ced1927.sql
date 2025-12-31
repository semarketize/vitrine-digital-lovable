-- Add status and tracking columns to abandoned_carts
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS status text DEFAULT 'abandoned';
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS contact_attempts integer DEFAULT 0;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS last_contact_at timestamp with time zone;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS lost_reason text;

-- Create index for status queries
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_status ON public.abandoned_carts(status);
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_store_status ON public.abandoned_carts(store_id, status);

-- Function to auto-update status when recovered_at is set
CREATE OR REPLACE FUNCTION public.update_abandoned_cart_status()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.recovered_at IS NOT NULL AND OLD.recovered_at IS NULL THEN
    NEW.status := 'recovered';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for auto-updating status
DROP TRIGGER IF EXISTS trigger_update_cart_status ON public.abandoned_carts;
CREATE TRIGGER trigger_update_cart_status
  BEFORE UPDATE ON public.abandoned_carts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_abandoned_cart_status();

-- Function to expire old abandoned carts
CREATE OR REPLACE FUNCTION public.expire_old_abandoned_carts(days_threshold integer DEFAULT 30)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  affected_count integer;
BEGIN
  UPDATE abandoned_carts
  SET status = 'expired'
  WHERE status = 'abandoned'
    AND created_at < NOW() - (days_threshold || ' days')::interval;
  
  GET DIAGNOSTICS affected_count = ROW_COUNT;
  RETURN affected_count;
END;
$$;