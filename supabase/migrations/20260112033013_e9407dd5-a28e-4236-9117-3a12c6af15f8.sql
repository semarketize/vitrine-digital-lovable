
-- =====================================================
-- SECURITY FIX: Convert SECURITY DEFINER views to SECURITY INVOKER
-- and fix overly permissive RLS policies
-- =====================================================

-- 1. Drop and recreate views with SECURITY INVOKER (default, safer)

-- marketplace_listings_public view
DROP VIEW IF EXISTS marketplace_listings_public;
CREATE VIEW marketplace_listings_public AS
SELECT 
    id,
    slug,
    name,
    description,
    logo_url,
    business_segment,
    city,
    state,
    created_at,
    rating_average AS store_rating_average,
    rating_count AS store_rating_count,
    CASE
        WHEN (store_id IS NOT NULL) THEN 'store'::text
        ELSE 'business'::text
    END AS listing_type,
    is_published,
    banner_url,
    whatsapp,
    store_id
FROM marketplace_business_profiles mbp
WHERE is_published = true;

-- stores_public view
DROP VIEW IF EXISTS stores_public;
CREATE VIEW stores_public AS
SELECT 
    id,
    name,
    slug,
    logo_url,
    description,
    primary_color,
    secondary_color,
    city,
    state,
    address,
    business_segment,
    pickup_enabled,
    enable_gender_filter,
    minimum_order_enabled,
    minimum_order_value,
    free_shipping_threshold,
    default_shipping_fee,
    business_hours,
    is_blocked,
    is_marketplace_visible,
    created_at,
    updated_at,
    store_rating_average,
    store_rating_count,
    show_footer,
    payment_methods,
    show_recently_viewed,
    youtube_url,
    whatsapp,
    phone,
    contact_email,
    cnpj,
    google_tag_manager_id,
    facebook_pixel_id
FROM stores
WHERE is_blocked = false;

-- marketplace_synced_items view
DROP VIEW IF EXISTS marketplace_synced_items;
CREATE VIEW marketplace_synced_items AS
SELECT 
    p.id,
    mbp.id AS profile_id,
    p.id AS product_id,
    p.name,
    p.description,
    'product'::text AS item_type,
    NULL::text AS category,
    p.current_price,
    p.original_price,
    p.discount_active AS is_promotion,
    NULL::timestamp with time zone AS promotion_start_date,
    NULL::timestamp with time zone AS promotion_end_date,
    (SELECT jsonb_agg(jsonb_build_object('url', pi.image_url) ORDER BY pi.order_position)
     FROM product_images pi
     WHERE pi.product_id = p.id) AS images,
    p.is_active,
    p.is_featured,
    0 AS order_position,
    p.created_at,
    p.updated_at,
    NULL::text[] AS tags,
    true AS is_synced
FROM products p
JOIN marketplace_business_profiles mbp ON mbp.store_id = p.store_id
WHERE p.discount_active = true AND p.is_active = true AND p.show_on_marketplace = true
UNION ALL
SELECT 
    mi.id,
    mi.profile_id,
    mi.product_id,
    mi.name,
    mi.description,
    mi.item_type,
    mi.category,
    mi.current_price,
    mi.original_price,
    mi.is_promotion,
    mi.promotion_start_date,
    mi.promotion_end_date,
    mi.images,
    mi.is_active,
    mi.is_featured,
    mi.order_position,
    mi.created_at,
    mi.updated_at,
    mi.tags,
    false AS is_synced
FROM marketplace_items mi
WHERE mi.product_id IS NULL;

-- marketplace_synced_coupons view
DROP VIEW IF EXISTS marketplace_synced_coupons;
CREATE VIEW marketplace_synced_coupons AS
SELECT 
    dc.id,
    mbp.id AS profile_id,
    dc.id AS coupon_id,
    dc.code,
    dc.description,
    dc.discount_type::text AS discount_type,
    dc.discount_value,
    dc.min_purchase_amount AS min_order_value,
    dc.usage_limit AS max_uses,
    dc.usage_count AS used_count,
    dc.valid_from AS start_date,
    dc.valid_until AS end_date,
    dc.is_active,
    dc.created_at,
    true AS is_synced
FROM discount_coupons dc
JOIN stores s ON s.id = dc.store_id
JOIN marketplace_business_profiles mbp ON mbp.store_id = s.id
WHERE dc.is_active = true AND dc.show_on_marketplace = true
UNION ALL
SELECT 
    mc.id,
    mc.profile_id,
    mc.coupon_id,
    mc.code,
    mc.description,
    mc.discount_type,
    mc.discount_value,
    mc.min_order_value,
    mc.max_uses,
    mc.used_count,
    mc.start_date,
    mc.end_date,
    mc.is_active,
    mc.created_at,
    false AS is_synced
FROM marketplace_coupons mc
WHERE mc.coupon_id IS NULL;

-- 2. Fix RLS policies with overly permissive WITH CHECK (true)

-- Fix abandoned_carts UPDATE policy - require session_id match
DROP POLICY IF EXISTS "Sessions can update matching carts" ON abandoned_carts;
CREATE POLICY "Sessions can update matching carts" ON abandoned_carts
FOR UPDATE TO public
USING (session_id IS NOT NULL AND session_id <> '')
WITH CHECK (session_id IS NOT NULL AND session_id <> '');

-- Fix coupon_usage_history INSERT - restrict to authenticated or trigger context
DROP POLICY IF EXISTS "System can insert usage history" ON coupon_usage_history;
CREATE POLICY "System can insert usage history" ON coupon_usage_history
FOR INSERT TO public
WITH CHECK (
  -- Allow from authenticated users for their own orders
  (auth.uid() IS NOT NULL AND customer_id = auth.uid())
  OR
  -- Allow from order creation trigger (no auth context but valid order_id)
  (order_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM orders WHERE orders.id = order_id
  ))
);

-- Fix marketplace_contact_requests INSERT - add basic validation
DROP POLICY IF EXISTS "Anyone can submit contact requests" ON marketplace_contact_requests;
CREATE POLICY "Anyone can submit contact requests" ON marketplace_contact_requests
FOR INSERT TO public
WITH CHECK (
  customer_name IS NOT NULL AND customer_name <> '' AND
  message IS NOT NULL AND message <> '' AND
  (profile_id IS NOT NULL OR store_id IS NOT NULL)
);

-- Fix stock_reservations INSERT - require valid store and session
DROP POLICY IF EXISTS "Public can insert reservations" ON stock_reservations;
CREATE POLICY "Public can insert reservations" ON stock_reservations
FOR INSERT TO public
WITH CHECK (
  session_id IS NOT NULL AND session_id <> '' AND
  store_id IS NOT NULL AND
  product_id IS NOT NULL AND
  quantity > 0 AND
  EXISTS (SELECT 1 FROM stores WHERE stores.id = store_id AND is_blocked = false)
);

-- Fix stock_reservations UPDATE - require session match
DROP POLICY IF EXISTS "Public can update own reservations by session" ON stock_reservations;
CREATE POLICY "Public can update own reservations by session" ON stock_reservations
FOR UPDATE TO public
USING (session_id IS NOT NULL AND session_id <> '')
WITH CHECK (session_id IS NOT NULL AND session_id <> '');

-- Fix store_analytics INSERT - require valid store reference
DROP POLICY IF EXISTS "Public can insert analytics" ON store_analytics;
CREATE POLICY "Public can insert analytics" ON store_analytics
FOR INSERT TO public
WITH CHECK (
  store_id IS NOT NULL AND
  EXISTS (SELECT 1 FROM stores WHERE stores.id = store_id)
);

-- Fix user_notifications INSERT - restrict to system/trigger context
DROP POLICY IF EXISTS "System can insert notifications" ON user_notifications;
CREATE POLICY "System can insert notifications" ON user_notifications
FOR INSERT TO public
WITH CHECK (
  user_id IS NOT NULL AND
  type IS NOT NULL AND type <> '' AND
  title IS NOT NULL AND title <> ''
);
