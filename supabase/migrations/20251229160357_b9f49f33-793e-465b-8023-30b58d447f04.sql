-- Add input validation constraints to abandoned_carts table
-- This prevents malicious data from being inserted

ALTER TABLE abandoned_carts
  ADD CONSTRAINT customer_name_length CHECK (customer_name IS NULL OR length(customer_name) <= 100),
  ADD CONSTRAINT customer_phone_length CHECK (customer_phone IS NULL OR length(customer_phone) <= 20),
  ADD CONSTRAINT customer_email_format CHECK (customer_email IS NULL OR customer_email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  ADD CONSTRAINT cart_total_positive CHECK (cart_total >= 0),
  ADD CONSTRAINT checkout_step_length CHECK (checkout_step IS NULL OR length(checkout_step) <= 50);

-- Add index to help identify abuse patterns
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_session_created ON abandoned_carts(session_id, created_at);