
-- =====================================================
-- 1. Recreate views with security_invoker = on
-- =====================================================

-- stores_public
DROP VIEW IF EXISTS public.stores_public;
CREATE VIEW public.stores_public
WITH (security_invoker = on) AS
SELECT id, name, slug, logo_url, description, primary_color, secondary_color,
       city, state, address, business_segment, pickup_enabled, enable_gender_filter,
       minimum_order_enabled, minimum_order_value, free_shipping_threshold,
       default_shipping_fee, business_hours, is_blocked, is_marketplace_visible,
       created_at, updated_at, store_rating_average, store_rating_count,
       show_footer, payment_methods, show_recently_viewed, youtube_url,
       whatsapp, phone, contact_email, cnpj, google_tag_manager_id, facebook_pixel_id
FROM stores
WHERE is_blocked = false;

-- marketplace_listings_public
DROP VIEW IF EXISTS public.marketplace_listings_public;
CREATE VIEW public.marketplace_listings_public
WITH (security_invoker = on) AS
SELECT id, slug, name, description, logo_url, business_segment, city, state,
       neighborhood, created_at, rating_average AS store_rating_average,
       rating_count AS store_rating_count,
       CASE WHEN store_id IS NOT NULL THEN 'store'::text ELSE 'business'::text END AS listing_type,
       is_published, banner_url, whatsapp, store_id
FROM marketplace_business_profiles mbp
WHERE is_published = true;

-- marketplace_synced_coupons
DROP VIEW IF EXISTS public.marketplace_synced_coupons;
CREATE VIEW public.marketplace_synced_coupons
WITH (security_invoker = on) AS
SELECT id, profile_id, coupon_id, discount_value, min_order_value, max_uses,
       used_count, start_date, end_date, is_active, created_at, code,
       description, discount_type,
       CASE WHEN coupon_id IS NOT NULL THEN true ELSE false END AS is_synced
FROM marketplace_coupons mc;

-- marketplace_synced_items
DROP VIEW IF EXISTS public.marketplace_synced_items;
CREATE VIEW public.marketplace_synced_items
WITH (security_invoker = on) AS
SELECT p.id, mbp.id AS profile_id, p.id AS product_id, p.name, p.description,
       'product'::text AS item_type, NULL::text AS category, p.current_price,
       p.original_price, p.discount_active AS is_promotion,
       NULL::timestamp with time zone AS promotion_start_date,
       NULL::timestamp with time zone AS promotion_end_date,
       (SELECT jsonb_agg(jsonb_build_object('url', pi.image_url) ORDER BY pi.order_position)
        FROM product_images pi WHERE pi.product_id = p.id) AS images,
       p.is_active, p.is_featured, 0 AS order_position,
       p.created_at, p.updated_at, NULL::text[] AS tags, true AS is_synced
FROM products p
JOIN marketplace_business_profiles mbp ON mbp.store_id = p.store_id
WHERE p.discount_active = true AND p.is_active = true AND p.show_on_marketplace = true
UNION ALL
SELECT mi.id, mi.profile_id, mi.product_id, mi.name, mi.description,
       mi.item_type, mi.category, mi.current_price, mi.original_price,
       mi.is_promotion, mi.promotion_start_date, mi.promotion_end_date,
       mi.images, mi.is_active, mi.is_featured, mi.order_position,
       mi.created_at, mi.updated_at, mi.tags, false AS is_synced
FROM marketplace_items mi
WHERE mi.product_id IS NULL;

-- Grant SELECT on views to anon and authenticated
GRANT SELECT ON public.stores_public TO anon, authenticated;
GRANT SELECT ON public.marketplace_listings_public TO anon, authenticated;
GRANT SELECT ON public.marketplace_synced_coupons TO anon, authenticated;
GRANT SELECT ON public.marketplace_synced_items TO anon, authenticated;

-- =====================================================
-- 2. FORCE ROW LEVEL SECURITY on all 56 tables
-- =====================================================
ALTER TABLE public.abandoned_carts FORCE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.admin_sessions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.announcements FORCE ROW LEVEL SECURITY;
ALTER TABLE public.city_delivery_fees FORCE ROW LEVEL SECURITY;
ALTER TABLE public.compliance_requests FORCE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_usage_history FORCE ROW LEVEL SECURITY;
ALTER TABLE public.customer_content_preferences FORCE ROW LEVEL SECURITY;
ALTER TABLE public.customer_favorites FORCE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_zones FORCE ROW LEVEL SECURITY;
ALTER TABLE public.discount_coupons FORCE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.featured_stores FORCE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_banners FORCE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_notifications FORCE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_popups FORCE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_business_profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_categories FORCE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_cities FORCE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_contact_requests FORCE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_coupons FORCE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_featured_banners FORCE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_gallery FORCE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_highlights FORCE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_items FORCE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_store_profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences FORCE ROW LEVEL SECURITY;
ALTER TABLE public.order_items FORCE ROW LEVEL SECURITY;
ALTER TABLE public.orders FORCE ROW LEVEL SECURITY;
ALTER TABLE public.platform_goals FORCE ROW LEVEL SECURITY;
ALTER TABLE public.product_availability_alerts FORCE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories FORCE ROW LEVEL SECURITY;
ALTER TABLE public.product_category_relations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.product_images FORCE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants FORCE ROW LEVEL SECURITY;
ALTER TABLE public.products FORCE ROW LEVEL SECURITY;
ALTER TABLE public.promotion_banners FORCE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.search_history FORCE ROW LEVEL SECURITY;
ALTER TABLE public.stock_reservations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.store_activity_logs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.store_analytics FORCE ROW LEVEL SECURITY;
ALTER TABLE public.store_banners FORCE ROW LEVEL SECURITY;
ALTER TABLE public.store_onboarding_progress FORCE ROW LEVEL SECURITY;
ALTER TABLE public.store_reviews FORCE ROW LEVEL SECURITY;
ALTER TABLE public.store_slug_history FORCE ROW LEVEL SECURITY;
ALTER TABLE public.store_subscriptions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.store_users FORCE ROW LEVEL SECURITY;
ALTER TABLE public.stores FORCE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_history FORCE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans FORCE ROW LEVEL SECURITY;
ALTER TABLE public.system_alerts FORCE ROW LEVEL SECURITY;
ALTER TABLE public.system_health_logs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.user_notifications FORCE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.user_subscriptions FORCE ROW LEVEL SECURITY;

-- =====================================================
-- 3. Add SELECT policy for authenticated users on stores
-- =====================================================
CREATE POLICY "Authenticated users can view non-blocked stores"
ON public.stores
FOR SELECT
TO authenticated
USING (is_blocked = false);
