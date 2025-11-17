-- Corrigir search_path da função get_subcategory_ids para segurança
CREATE OR REPLACE FUNCTION get_subcategory_ids(category_id uuid)
RETURNS TABLE (id uuid) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;