-- Fix Security Issues

-- 1. Drop unused views that bypass RLS
-- These views are not used in the application code and create security risks
DROP VIEW IF EXISTS low_stock_products CASCADE;
DROP VIEW IF EXISTS coupon_status CASCADE;

-- 2. Fix SECURITY DEFINER functions to have immutable search_path
-- This prevents search_path manipulation attacks

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN 'ORD-' || 
         TO_CHAR(NOW(), 'YYYYMMDD-HH24MISS') || '-' || 
         LPAD(FLOOR(RANDOM() * 100000000)::TEXT, 8, '0');
END;
$$;

CREATE OR REPLACE FUNCTION public.set_order_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.order_number IS NULL THEN
    NEW.order_number := generate_order_number();
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.restore_order_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status != 'cancelled' THEN
    UPDATE products p
    SET stock_quantity = p.stock_quantity + oi.quantity
    FROM order_items oi
    WHERE oi.order_id = NEW.id
      AND oi.product_id = p.id
      AND p.stock_quantity IS NOT NULL;
  END IF;
  RETURN NEW;
END;
$$;