-- Add zip_code column to marketplace_business_profiles
ALTER TABLE public.marketplace_business_profiles
ADD COLUMN IF NOT EXISTS zip_code TEXT;

-- Add comment for documentation
COMMENT ON COLUMN public.marketplace_business_profiles.zip_code IS 'CEP do negócio para localização';