-- Add hierarchy columns to marketplace_categories
ALTER TABLE marketplace_categories
ADD COLUMN IF NOT EXISTS parent_category_id UUID REFERENCES marketplace_categories(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS level INTEGER NOT NULL DEFAULT 0;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_marketplace_categories_parent ON marketplace_categories(parent_category_id);

-- Create function to get all subcategory IDs recursively
CREATE OR REPLACE FUNCTION get_marketplace_subcategory_ids(category_id UUID)
RETURNS TABLE(id UUID) AS $$
BEGIN
  RETURN QUERY
  WITH RECURSIVE subcategories AS (
    SELECT mc.id
    FROM marketplace_categories mc
    WHERE mc.id = category_id
    
    UNION ALL
    
    SELECT mc.id
    FROM marketplace_categories mc
    INNER JOIN subcategories s ON mc.parent_category_id = s.id
  )
  SELECT subcategories.id FROM subcategories;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Update sync trigger to handle hierarchy
CREATE OR REPLACE FUNCTION sync_category_stores_count()
RETURNS TRIGGER AS $$
BEGIN
  -- Update new category count
  IF NEW.business_segment IS NOT NULL THEN
    UPDATE marketplace_categories
    SET stores_count = (
      SELECT COUNT(*) FROM stores 
      WHERE business_segment = NEW.business_segment 
      AND (is_blocked = false OR is_blocked IS NULL)
    )
    WHERE name = NEW.business_segment;
  END IF;
  
  -- Update old category count on UPDATE
  IF TG_OP = 'UPDATE' AND OLD.business_segment IS DISTINCT FROM NEW.business_segment THEN
    IF OLD.business_segment IS NOT NULL THEN
      UPDATE marketplace_categories
      SET stores_count = (
        SELECT COUNT(*) FROM stores 
        WHERE business_segment = OLD.business_segment 
        AND (is_blocked = false OR is_blocked IS NULL)
      )
      WHERE name = OLD.business_segment;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;