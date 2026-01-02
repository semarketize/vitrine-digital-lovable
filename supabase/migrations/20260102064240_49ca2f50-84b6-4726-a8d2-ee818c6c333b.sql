-- Add per-customer usage limit to discount_coupons
ALTER TABLE public.discount_coupons 
ADD COLUMN IF NOT EXISTS usage_limit_per_customer integer DEFAULT NULL;

-- Add comment explaining the field
COMMENT ON COLUMN public.discount_coupons.usage_limit_per_customer IS 'Maximum number of times a single customer can use this coupon (NULL = unlimited)';

-- Create coupon usage history table
CREATE TABLE public.coupon_usage_history (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  coupon_id uuid NOT NULL REFERENCES public.discount_coupons(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  customer_email text,
  customer_document text,
  used_at timestamp with time zone NOT NULL DEFAULT now(),
  discount_applied numeric NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create indexes for fast lookups
CREATE INDEX idx_coupon_usage_coupon_id ON public.coupon_usage_history(coupon_id);
CREATE INDEX idx_coupon_usage_customer_id ON public.coupon_usage_history(customer_id);
CREATE INDEX idx_coupon_usage_customer_email ON public.coupon_usage_history(customer_email);
CREATE INDEX idx_coupon_usage_customer_document ON public.coupon_usage_history(customer_document);
CREATE INDEX idx_coupon_usage_store_id ON public.coupon_usage_history(store_id);

-- Enable RLS
ALTER TABLE public.coupon_usage_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Store owners can view usage history"
ON public.coupon_usage_history
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM stores 
    WHERE stores.id = coupon_usage_history.store_id 
    AND stores.user_id = auth.uid()
  )
);

CREATE POLICY "Admins can view all usage history"
ON public.coupon_usage_history
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "System can insert usage history"
ON public.coupon_usage_history
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Customers can view own usage"
ON public.coupon_usage_history
FOR SELECT
USING (customer_id = auth.uid());

-- Function to check customer coupon usage
CREATE OR REPLACE FUNCTION public.check_customer_coupon_usage(
  p_coupon_code text,
  p_store_id uuid,
  p_customer_id uuid DEFAULT NULL,
  p_customer_email text DEFAULT NULL,
  p_customer_document text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_coupon RECORD;
  v_usage_count integer;
  v_result jsonb;
BEGIN
  -- Get coupon info
  SELECT id, code, usage_limit_per_customer, is_active
  INTO v_coupon
  FROM discount_coupons
  WHERE code = p_coupon_code
    AND store_id = p_store_id
    AND is_active = true;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'error', 'Cupom não encontrado');
  END IF;
  
  -- If no per-customer limit, return valid
  IF v_coupon.usage_limit_per_customer IS NULL THEN
    RETURN jsonb_build_object('valid', true, 'usage_count', 0, 'limit', NULL);
  END IF;
  
  -- Count customer usage by customer_id, email, or document
  SELECT COUNT(*)
  INTO v_usage_count
  FROM coupon_usage_history
  WHERE coupon_id = v_coupon.id
    AND (
      (p_customer_id IS NOT NULL AND customer_id = p_customer_id)
      OR (p_customer_email IS NOT NULL AND LOWER(customer_email) = LOWER(p_customer_email))
      OR (p_customer_document IS NOT NULL AND customer_document = p_customer_document)
    );
  
  -- Check if limit exceeded
  IF v_usage_count >= v_coupon.usage_limit_per_customer THEN
    RETURN jsonb_build_object(
      'valid', false, 
      'error', 'Você já utilizou este cupom o número máximo de vezes permitido',
      'usage_count', v_usage_count,
      'limit', v_coupon.usage_limit_per_customer
    );
  END IF;
  
  RETURN jsonb_build_object(
    'valid', true, 
    'usage_count', v_usage_count,
    'limit', v_coupon.usage_limit_per_customer,
    'remaining', v_coupon.usage_limit_per_customer - v_usage_count
  );
END;
$$;

-- Function to record coupon usage (called after order creation)
CREATE OR REPLACE FUNCTION public.record_coupon_usage()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_coupon_id uuid;
  v_customer_email text;
  v_customer_document text;
BEGIN
  -- Only process if order has a coupon
  IF NEW.coupon_code IS NOT NULL THEN
    -- Get coupon ID
    SELECT id INTO v_coupon_id
    FROM discount_coupons
    WHERE code = NEW.coupon_code
      AND store_id = NEW.store_id;
    
    IF v_coupon_id IS NOT NULL THEN
      -- Get customer info if exists
      IF NEW.customer_id IS NOT NULL THEN
        SELECT email INTO v_customer_email
        FROM customers
        WHERE id = NEW.customer_id;
      END IF;
      
      -- Insert usage record
      INSERT INTO coupon_usage_history (
        coupon_id,
        store_id,
        customer_id,
        order_id,
        customer_email,
        customer_document,
        discount_applied
      ) VALUES (
        v_coupon_id,
        NEW.store_id,
        NEW.customer_id,
        NEW.id,
        COALESCE(v_customer_email, ''),
        NEW.customer_document,
        COALESCE(NEW.discount_amount, 0)
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger to record usage after order
DROP TRIGGER IF EXISTS record_coupon_usage_trigger ON public.orders;
CREATE TRIGGER record_coupon_usage_trigger
  AFTER INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.record_coupon_usage();