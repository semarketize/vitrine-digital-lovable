-- Add new address columns to stores table
ALTER TABLE stores ADD COLUMN IF NOT EXISTS street text;
ALTER TABLE stores ADD COLUMN IF NOT EXISTS neighborhood text;
ALTER TABLE stores ADD COLUMN IF NOT EXISTS street_number text;
ALTER TABLE stores ADD COLUMN IF NOT EXISTS complement text;