-- Recriar view stores_public com todos os campos necessários para a vitrine
DROP VIEW IF EXISTS public.stores_public;

CREATE VIEW public.stores_public 
WITH (security_invoker = false)
AS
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
  whatsapp,
  contact_email,
  street,
  neighborhood,
  street_number,
  zip_code,
  complement,
  address,
  phone,
  latitude,
  longitude,
  -- Campos adicionais que estavam faltando:
  show_footer,
  cnpj,
  payment_methods,
  youtube_url,
  show_recently_viewed
FROM public.stores
WHERE (is_blocked = false OR is_blocked IS NULL);

-- Garantir permissões para usuários anônimos e autenticados
GRANT SELECT ON public.stores_public TO anon, authenticated;