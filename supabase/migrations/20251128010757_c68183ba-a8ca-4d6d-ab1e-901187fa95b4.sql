-- Add new fields to stores table for city, zip_code, and business_segment
ALTER TABLE stores 
ADD COLUMN IF NOT EXISTS city text,
ADD COLUMN IF NOT EXISTS zip_code text,
ADD COLUMN IF NOT EXISTS business_segment text;