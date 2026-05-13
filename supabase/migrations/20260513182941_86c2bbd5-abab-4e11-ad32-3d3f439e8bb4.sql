-- Lock down internal SECURITY DEFINER helpers from being directly callable by anon/authenticated.
-- These functions exist for triggers and scheduled maintenance only — clients should never invoke them.

REVOKE EXECUTE ON FUNCTION public.validate_abandoned_cart_insert() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.cleanup_expired_reservations() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.cleanup_old_abandoned_carts() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.expire_old_abandoned_carts(integer) FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.generate_order_number() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.generate_city_slug(text) FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.generate_marketplace_slug(text) FROM anon, authenticated, public;