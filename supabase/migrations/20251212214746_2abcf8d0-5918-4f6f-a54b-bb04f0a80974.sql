-- Add store response columns to product_reviews
ALTER TABLE public.product_reviews
ADD COLUMN store_response TEXT,
ADD COLUMN response_at TIMESTAMP WITH TIME ZONE;