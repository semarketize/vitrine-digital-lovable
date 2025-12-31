-- Adicionar coluna de controle de sincronização
ALTER TABLE marketplace_business_profiles 
ADD COLUMN IF NOT EXISTS use_store_data BOOLEAN DEFAULT true;

-- Comentário explicativo
COMMENT ON COLUMN marketplace_business_profiles.use_store_data IS 
'Quando true, dados básicos são sincronizados automaticamente da loja (stores)';

-- Função para sincronizar dados da loja com perfil do marketplace
CREATE OR REPLACE FUNCTION sync_store_to_marketplace_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Atualizar perfil do marketplace vinculado quando usar dados da loja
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
    updated_at = NOW()
  WHERE store_id = NEW.id
    AND use_store_data = true;
  
  RETURN NEW;
END;
$$;

-- Remover trigger se existir para evitar duplicação
DROP TRIGGER IF EXISTS trigger_sync_store_to_marketplace ON stores;

-- Criar trigger para executar sincronização
CREATE TRIGGER trigger_sync_store_to_marketplace
AFTER UPDATE ON stores
FOR EACH ROW
EXECUTE FUNCTION sync_store_to_marketplace_profile();