-- Add show_on_marketplace column to products
ALTER TABLE products ADD COLUMN IF NOT EXISTS show_on_marketplace boolean DEFAULT true;

COMMENT ON COLUMN products.show_on_marketplace IS 'Controla se o produto deve aparecer no marketplace';

-- Add unique constraint on product_id to enable ON CONFLICT
ALTER TABLE marketplace_items 
ADD CONSTRAINT marketplace_items_product_id_unique UNIQUE (product_id);

-- Function to sync product to marketplace_items
CREATE OR REPLACE FUNCTION sync_product_to_marketplace()
RETURNS TRIGGER AS $$
DECLARE
  v_profile_id uuid;
  v_images jsonb;
BEGIN
  -- Buscar o profile_id do marketplace baseado no store_id
  SELECT id INTO v_profile_id 
  FROM marketplace_business_profiles 
  WHERE store_id = NEW.store_id;
  
  -- Se não tem perfil de marketplace, não sincroniza
  IF v_profile_id IS NULL THEN
    RETURN NEW;
  END IF;
  
  -- Buscar imagens do produto
  SELECT COALESCE(jsonb_agg(image_url ORDER BY order_position), '[]'::jsonb) INTO v_images
  FROM product_images 
  WHERE product_id = NEW.id;
  
  -- Se show_on_marketplace = false ou produto inativo, remove do marketplace
  IF NEW.show_on_marketplace = false OR NEW.is_active = false THEN
    DELETE FROM marketplace_items WHERE product_id = NEW.id;
    RETURN NEW;
  END IF;
  
  -- Upsert no marketplace_items
  INSERT INTO marketplace_items (
    profile_id,
    product_id,
    name,
    description,
    item_type,
    current_price,
    original_price,
    is_promotion,
    images,
    is_active
  ) VALUES (
    v_profile_id,
    NEW.id,
    NEW.name,
    NEW.description,
    'product',
    NEW.current_price,
    CASE WHEN NEW.discount_active THEN NEW.original_price ELSE NULL END,
    COALESCE(NEW.discount_active, false),
    v_images,
    true
  )
  ON CONFLICT (product_id) 
  DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    current_price = EXCLUDED.current_price,
    original_price = EXCLUDED.original_price,
    is_promotion = EXCLUDED.is_promotion,
    images = EXCLUDED.images,
    is_active = EXCLUDED.is_active,
    updated_at = now();
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger for INSERT and UPDATE on products
DROP TRIGGER IF EXISTS trigger_sync_product_to_marketplace ON products;
CREATE TRIGGER trigger_sync_product_to_marketplace
AFTER INSERT OR UPDATE ON products
FOR EACH ROW
EXECUTE FUNCTION sync_product_to_marketplace();

-- Function to delete from marketplace when product is deleted
CREATE OR REPLACE FUNCTION delete_product_from_marketplace()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM marketplace_items WHERE product_id = OLD.id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger for DELETE on products
DROP TRIGGER IF EXISTS trigger_delete_product_from_marketplace ON products;
CREATE TRIGGER trigger_delete_product_from_marketplace
AFTER DELETE ON products
FOR EACH ROW
EXECUTE FUNCTION delete_product_from_marketplace();

-- Function to sync product images to marketplace
CREATE OR REPLACE FUNCTION sync_product_images_to_marketplace()
RETURNS TRIGGER AS $$
DECLARE
  v_images jsonb;
  v_product_id uuid;
BEGIN
  -- Determinar o product_id afetado
  v_product_id := COALESCE(NEW.product_id, OLD.product_id);
  
  -- Buscar todas as imagens do produto
  SELECT COALESCE(jsonb_agg(image_url ORDER BY order_position), '[]'::jsonb) INTO v_images
  FROM product_images 
  WHERE product_id = v_product_id;
  
  -- Atualizar no marketplace_items
  UPDATE marketplace_items 
  SET images = v_images, updated_at = now()
  WHERE product_id = v_product_id;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger for image changes
DROP TRIGGER IF EXISTS trigger_sync_product_images ON product_images;
CREATE TRIGGER trigger_sync_product_images
AFTER INSERT OR UPDATE OR DELETE ON product_images
FOR EACH ROW
EXECUTE FUNCTION sync_product_images_to_marketplace();

-- Initial sync: Synchronize existing active products to marketplace
INSERT INTO marketplace_items (
  profile_id,
  product_id,
  name,
  description,
  item_type,
  current_price,
  original_price,
  is_promotion,
  images,
  is_active
)
SELECT 
  mbp.id as profile_id,
  p.id as product_id,
  p.name,
  p.description,
  'product' as item_type,
  p.current_price,
  CASE WHEN p.discount_active THEN p.original_price ELSE NULL END,
  COALESCE(p.discount_active, false) as is_promotion,
  COALESCE((
    SELECT jsonb_agg(pi.image_url ORDER BY pi.order_position)
    FROM product_images pi 
    WHERE pi.product_id = p.id
  ), '[]'::jsonb) as images,
  true as is_active
FROM products p
INNER JOIN stores s ON p.store_id = s.id
INNER JOIN marketplace_business_profiles mbp ON mbp.store_id = s.id
WHERE p.is_active = true
  AND COALESCE(p.show_on_marketplace, true) = true
  AND NOT EXISTS (
    SELECT 1 FROM marketplace_items mi WHERE mi.product_id = p.id
  )
ON CONFLICT (product_id) DO NOTHING;