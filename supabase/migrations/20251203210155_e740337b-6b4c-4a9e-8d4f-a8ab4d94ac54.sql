-- Add geo-targeting columns to marketing_popups table
ALTER TABLE public.marketing_popups 
ADD COLUMN IF NOT EXISTS target_type TEXT DEFAULT 'all',
ADD COLUMN IF NOT EXISTS target_states TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS target_cities TEXT[] DEFAULT '{}';