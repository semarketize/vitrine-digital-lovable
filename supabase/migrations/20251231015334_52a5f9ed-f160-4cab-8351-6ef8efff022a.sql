-- Add column to control "Recently Viewed" section visibility
ALTER TABLE public.stores 
ADD COLUMN IF NOT EXISTS show_recently_viewed boolean DEFAULT true;