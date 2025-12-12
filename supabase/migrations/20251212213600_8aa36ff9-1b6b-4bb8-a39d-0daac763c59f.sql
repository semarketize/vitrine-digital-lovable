-- Create product_reviews table
CREATE TABLE public.product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text,
  is_verified_purchase boolean DEFAULT false,
  is_approved boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_reviews_product ON product_reviews(product_id);
CREATE INDEX idx_reviews_customer ON product_reviews(customer_id);
CREATE INDEX idx_reviews_approved ON product_reviews(product_id, is_approved);

-- Unique constraint: one review per customer per product
CREATE UNIQUE INDEX idx_reviews_unique ON product_reviews(product_id, customer_id);

-- Add cache columns to products table
ALTER TABLE products ADD COLUMN rating_average numeric(2,1) DEFAULT 0;
ALTER TABLE products ADD COLUMN rating_count integer DEFAULT 0;

-- Enable RLS
ALTER TABLE product_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_reviews FORCE ROW LEVEL SECURITY;

-- Trigger function to update product rating cache
CREATE OR REPLACE FUNCTION public.update_product_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_product_id uuid;
BEGIN
  target_product_id := COALESCE(NEW.product_id, OLD.product_id);
  
  UPDATE products SET
    rating_average = COALESCE((
      SELECT ROUND(AVG(rating)::numeric, 1)
      FROM product_reviews
      WHERE product_id = target_product_id
      AND is_approved = true
    ), 0),
    rating_count = COALESCE((
      SELECT COUNT(*)
      FROM product_reviews
      WHERE product_id = target_product_id
      AND is_approved = true
    ), 0)
  WHERE id = target_product_id;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Create trigger
CREATE TRIGGER trigger_update_product_rating
AFTER INSERT OR UPDATE OR DELETE ON product_reviews
FOR EACH ROW EXECUTE FUNCTION update_product_rating();

-- Trigger for updated_at
CREATE TRIGGER update_reviews_updated_at
BEFORE UPDATE ON product_reviews
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- RLS Policies

-- Public can view approved reviews
CREATE POLICY "Public can view approved reviews"
ON product_reviews FOR SELECT
USING (is_approved = true);

-- Customers can insert their own reviews
CREATE POLICY "Customers can insert own reviews"
ON product_reviews FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = customer_id);

-- Customers can update their own reviews
CREATE POLICY "Customers can update own reviews"
ON product_reviews FOR UPDATE
TO authenticated
USING (auth.uid() = customer_id)
WITH CHECK (auth.uid() = customer_id);

-- Customers can delete their own reviews
CREATE POLICY "Customers can delete own reviews"
ON product_reviews FOR DELETE
TO authenticated
USING (auth.uid() = customer_id);

-- Store owners can view all reviews for their products
CREATE POLICY "Store owners view product reviews"
ON product_reviews FOR SELECT
TO authenticated
USING (EXISTS (
  SELECT 1 FROM products p
  JOIN stores s ON p.store_id = s.id
  WHERE p.id = product_reviews.product_id
  AND s.user_id = auth.uid()
));

-- Store owners can update review approval status
CREATE POLICY "Store owners manage review approval"
ON product_reviews FOR UPDATE
TO authenticated
USING (EXISTS (
  SELECT 1 FROM products p
  JOIN stores s ON p.store_id = s.id
  WHERE p.id = product_reviews.product_id
  AND s.user_id = auth.uid()
));