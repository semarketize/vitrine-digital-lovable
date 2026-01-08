-- Remove the duplicate create_order function (version without p_session_id)
-- This fixes the PGRST203 error caused by ambiguous function calls

DROP FUNCTION IF EXISTS public.create_order(
  uuid, 
  public.customer_type, 
  public.delivery_option, 
  text, 
  text, 
  text, 
  text, 
  text, 
  numeric, 
  numeric, 
  numeric, 
  text, 
  numeric, 
  jsonb
);