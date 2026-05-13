-- Shared rate limit storage for edge functions running on multiple instances
CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
  key TEXT PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limit_buckets FORCE ROW LEVEL SECURITY;

-- No public/auth policies — only service_role (which bypasses RLS) can access.

CREATE INDEX IF NOT EXISTS idx_rate_limit_window ON public.rate_limit_buckets(window_start);

-- Atomic check-and-increment. Returns TRUE when the request is allowed,
-- FALSE when the caller exceeded `_max` requests in the rolling window.
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  _key TEXT,
  _max INTEGER,
  _window_seconds INTEGER
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := now();
  v_count INTEGER;
  v_window_start TIMESTAMPTZ;
BEGIN
  INSERT INTO public.rate_limit_buckets (key, window_start, count, updated_at)
  VALUES (_key, v_now, 1, v_now)
  ON CONFLICT (key) DO UPDATE
    SET
      window_start = CASE
        WHEN public.rate_limit_buckets.window_start < v_now - make_interval(secs => _window_seconds)
          THEN v_now
        ELSE public.rate_limit_buckets.window_start
      END,
      count = CASE
        WHEN public.rate_limit_buckets.window_start < v_now - make_interval(secs => _window_seconds)
          THEN 1
        ELSE public.rate_limit_buckets.count + 1
      END,
      updated_at = v_now
  RETURNING count, window_start INTO v_count, v_window_start;

  RETURN v_count <= _max;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.check_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(TEXT, INTEGER, INTEGER) TO service_role;

-- Maintenance helper to purge stale buckets (older than 1 day)
CREATE OR REPLACE FUNCTION public.cleanup_rate_limit_buckets()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM public.rate_limit_buckets
  WHERE updated_at < now() - INTERVAL '1 day';
$$;

REVOKE EXECUTE ON FUNCTION public.cleanup_rate_limit_buckets() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_rate_limit_buckets() TO service_role;