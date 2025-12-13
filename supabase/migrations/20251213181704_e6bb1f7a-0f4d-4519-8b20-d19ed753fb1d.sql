-- Add is_published column to marketplace_store_profiles
ALTER TABLE public.marketplace_store_profiles 
ADD COLUMN IF NOT EXISTS is_published boolean DEFAULT false;

-- Update RLS policy for public viewing to check is_published
DROP POLICY IF EXISTS "Public can view marketplace profiles" ON public.marketplace_store_profiles;

CREATE POLICY "Public can view published marketplace profiles" 
ON public.marketplace_store_profiles 
FOR SELECT 
USING (is_published = true);

-- Keep the existing policies for store owners and admins as they need to see all profiles