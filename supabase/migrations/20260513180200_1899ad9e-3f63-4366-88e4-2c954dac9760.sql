
-- 1. search_history: remove anonymous read access
DROP POLICY IF EXISTS "Users can view own search history" ON public.search_history;
CREATE POLICY "Users can view own search history"
ON public.search_history FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 2. Revoke EXECUTE from anon/authenticated on trigger-only SECURITY DEFINER functions
DO $$
DECLARE
  fn text;
  trigger_only_fns text[] := ARRAY[
    'assign_default_plan_to_user',
    'auto_cash_movement_on_order',
    'delete_coupon_from_marketplace',
    'delete_product_from_marketplace',
    'ensure_single_default_address',
    'handle_new_customer',
    'increment_coupon_usage',
    'notify_back_in_stock',
    'notify_price_drop',
    'notify_store_followers',
    'record_coupon_usage',
    'restore_order_stock',
    'save_old_slug',
    'set_order_number',
    'sync_category_stores_count',
    'sync_coupon_to_marketplace',
    'sync_coupon_usage',
    'sync_marketplace_city',
    'sync_product_images_to_marketplace',
    'sync_product_to_marketplace',
    'sync_store_to_marketplace_profile',
    'update_abandoned_cart_status',
    'update_product_rating',
    'update_product_search_vector',
    'update_store_rating',
    'update_updated_at_column',
    'upsert_store_customer_on_order',
    'sync_coupon_usage'
  ];
BEGIN
  FOREACH fn IN ARRAY trigger_only_fns LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION public.%I() FROM PUBLIC, anon, authenticated', fn);
  END LOOP;
END $$;
