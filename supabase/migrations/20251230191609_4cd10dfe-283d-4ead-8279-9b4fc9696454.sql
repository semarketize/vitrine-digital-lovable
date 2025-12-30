-- Add page_placement column to identify which page the banner should appear on
ALTER TABLE marketing_banners 
ADD COLUMN IF NOT EXISTS page_placement text DEFAULT 'home';

-- Add mobile_only column for banners that should only appear on mobile
ALTER TABLE marketing_banners 
ADD COLUMN IF NOT EXISTS mobile_only boolean DEFAULT false;

-- Create index for better performance on page_placement queries
CREATE INDEX IF NOT EXISTS idx_marketing_banners_placement ON marketing_banners(page_placement);

-- Add comment for documentation
COMMENT ON COLUMN marketing_banners.page_placement IS 'Page where banner appears: home, category, promotions, coupons, search, all';
COMMENT ON COLUMN marketing_banners.mobile_only IS 'If true, banner only appears on mobile devices';