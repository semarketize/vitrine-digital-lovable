-- Adicionar campos de endereço completo em marketplace_business_profiles
ALTER TABLE marketplace_business_profiles
ADD COLUMN IF NOT EXISTS street TEXT,
ADD COLUMN IF NOT EXISTS neighborhood TEXT,
ADD COLUMN IF NOT EXISTS street_number TEXT,
ADD COLUMN IF NOT EXISTS complement TEXT;

-- Atualizar função de sincronização para incluir campos de endereço
CREATE OR REPLACE FUNCTION public.sync_store_to_marketplace_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  UPDATE marketplace_business_profiles
  SET 
    name = COALESCE(NEW.name, name),
    logo_url = COALESCE(NEW.logo_url, logo_url),
    city = COALESCE(NEW.city, city),
    state = COALESCE(NEW.state, state),
    whatsapp = COALESCE(NEW.whatsapp, whatsapp),
    business_segment = COALESCE(NEW.business_segment, business_segment),
    business_hours = COALESCE(NEW.business_hours, business_hours),
    description = COALESCE(NEW.description, description),
    zip_code = COALESCE(NEW.zip_code, zip_code),
    street = COALESCE(NEW.street, street),
    neighborhood = COALESCE(NEW.neighborhood, neighborhood),
    street_number = COALESCE(NEW.street_number, street_number),
    complement = COALESCE(NEW.complement, complement),
    updated_at = NOW()
  WHERE store_id = NEW.id
    AND use_store_data = true;
  
  RETURN NEW;
END;
$$;

-- Sincronizar dados existentes das lojas que já têm perfil de marketplace
UPDATE marketplace_business_profiles mbp
SET 
  street = s.street,
  neighborhood = s.neighborhood,
  street_number = s.street_number,
  complement = s.complement
FROM stores s
WHERE mbp.store_id = s.id
  AND mbp.use_store_data = true;