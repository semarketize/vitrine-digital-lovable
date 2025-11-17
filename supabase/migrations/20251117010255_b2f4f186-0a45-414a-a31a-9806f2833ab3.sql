-- FASE 1: Adicionar suporte a hierarquia de categorias

-- 1.1 Adicionar coluna parent_category_id para criar hierarquia
ALTER TABLE product_categories 
ADD COLUMN parent_category_id uuid REFERENCES product_categories(id) ON DELETE CASCADE;

-- 1.2 Adicionar coluna level para facilitar queries (0 = principal, 1+ = subcategoria)
ALTER TABLE product_categories 
ADD COLUMN level integer DEFAULT 0 NOT NULL;

-- 1.3 Criar índices para melhorar performance
CREATE INDEX idx_parent_category_id ON product_categories(parent_category_id);
CREATE INDEX idx_store_parent_level ON product_categories(store_id, parent_category_id, level);

-- 1.4 Adicionar constraint para prevenir loops infinitos (categoria não pode ser pai de si mesma)
ALTER TABLE product_categories 
ADD CONSTRAINT prevent_self_reference 
CHECK (id != parent_category_id);

-- 1.5 Criar função recursiva para obter todas as subcategorias de uma categoria
CREATE OR REPLACE FUNCTION get_subcategory_ids(category_id uuid)
RETURNS TABLE (id uuid) AS $$
BEGIN
  RETURN QUERY
  WITH RECURSIVE subcategories AS (
    -- Categoria inicial
    SELECT pc.id
    FROM product_categories pc
    WHERE pc.id = category_id
    
    UNION ALL
    
    -- Subcategorias recursivamente
    SELECT pc.id
    FROM product_categories pc
    INNER JOIN subcategories s ON pc.parent_category_id = s.id
  )
  SELECT subcategories.id FROM subcategories;
END;
$$ LANGUAGE plpgsql;

-- Comentários para documentação
COMMENT ON COLUMN product_categories.parent_category_id IS 'ID da categoria pai (NULL para categorias principais)';
COMMENT ON COLUMN product_categories.level IS 'Nível hierárquico (0 = principal, 1 = subcategoria, 2 = sub-subcategoria)';
COMMENT ON FUNCTION get_subcategory_ids IS 'Retorna recursivamente todos os IDs de subcategorias de uma categoria';