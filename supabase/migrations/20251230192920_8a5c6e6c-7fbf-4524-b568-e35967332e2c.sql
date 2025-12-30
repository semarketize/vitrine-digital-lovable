-- Add geo-targeting columns to marketplace_featured_banners
ALTER TABLE marketplace_featured_banners 
ADD COLUMN target_type text DEFAULT 'all';

ALTER TABLE marketplace_featured_banners 
ADD COLUMN target_states text[] DEFAULT '{}';

ALTER TABLE marketplace_featured_banners 
ADD COLUMN target_cities text[] DEFAULT '{}';