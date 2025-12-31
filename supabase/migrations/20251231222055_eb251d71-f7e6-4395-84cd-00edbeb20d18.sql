-- Fase 1: Corrigir função de sincronização para tratar strings vazias
CREATE OR REPLACE FUNCTION public.sync_store_to_marketplace_profile()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE marketplace_business_profiles
  SET 
    name = CASE WHEN NEW.name IS NOT NULL AND NEW.name != '' THEN NEW.name ELSE name END,
    logo_url = COALESCE(NEW.logo_url, logo_url),
    city = CASE WHEN NEW.city IS NOT NULL AND NEW.city != '' THEN NEW.city ELSE city END,
    state = CASE WHEN NEW.state IS NOT NULL AND NEW.state != '' THEN NEW.state ELSE state END,
    whatsapp = CASE WHEN NEW.whatsapp IS NOT NULL AND NEW.whatsapp != '' THEN NEW.whatsapp ELSE whatsapp END,
    business_segment = COALESCE(NEW.business_segment, business_segment),
    business_hours = COALESCE(NEW.business_hours, business_hours),
    description = COALESCE(NEW.description, description),
    zip_code = CASE WHEN NEW.zip_code IS NOT NULL AND NEW.zip_code != '' THEN NEW.zip_code ELSE zip_code END,
    street = CASE WHEN NEW.street IS NOT NULL AND NEW.street != '' THEN NEW.street ELSE street END,
    neighborhood = CASE WHEN NEW.neighborhood IS NOT NULL AND NEW.neighborhood != '' THEN NEW.neighborhood ELSE neighborhood END,
    street_number = CASE WHEN NEW.street_number IS NOT NULL AND NEW.street_number != '' THEN NEW.street_number ELSE street_number END,
    complement = COALESCE(NEW.complement, complement),
    updated_at = NOW()
  WHERE store_id = NEW.id
    AND use_store_data = true;
  
  RETURN NEW;
END;
$function$;

-- Fase 2: Sincronizar dados existentes que não foram sincronizados corretamente
UPDATE marketplace_business_profiles mbp
SET 
  zip_code = COALESCE(NULLIF(s.zip_code, ''), mbp.zip_code),
  street = COALESCE(NULLIF(s.street, ''), mbp.street),
  neighborhood = COALESCE(NULLIF(s.neighborhood, ''), mbp.neighborhood),
  street_number = COALESCE(NULLIF(s.street_number, ''), mbp.street_number),
  complement = COALESCE(s.complement, mbp.complement),
  city = COALESCE(NULLIF(s.city, ''), mbp.city),
  state = COALESCE(NULLIF(s.state, ''), mbp.state),
  whatsapp = COALESCE(NULLIF(s.whatsapp, ''), mbp.whatsapp),
  name = COALESCE(NULLIF(s.name, ''), mbp.name),
  logo_url = COALESCE(s.logo_url, mbp.logo_url),
  description = COALESCE(s.description, mbp.description),
  business_segment = COALESCE(s.business_segment, mbp.business_segment),
  business_hours = COALESCE(s.business_hours, mbp.business_hours),
  updated_at = NOW()
FROM stores s
WHERE mbp.store_id = s.id
  AND mbp.use_store_data = true;