-- Add usage_type column to discount_coupons (stores with online storefront)
ALTER TABLE discount_coupons 
ADD COLUMN IF NOT EXISTS usage_type text DEFAULT 'online';

-- Add usage_type column to marketplace_coupons (marketplace businesses)
ALTER TABLE marketplace_coupons 
ADD COLUMN IF NOT EXISTS usage_type text DEFAULT 'in_store';

-- Add check constraints
ALTER TABLE discount_coupons 
ADD CONSTRAINT discount_coupons_usage_type_check 
CHECK (usage_type IN ('online', 'in_store', 'both'));

ALTER TABLE marketplace_coupons 
ADD CONSTRAINT marketplace_coupons_usage_type_check 
CHECK (usage_type IN ('online', 'in_store', 'both'));