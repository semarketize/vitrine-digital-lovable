-- Add zip_code column to customers table
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS zip_code text;

-- Add comment for documentation
COMMENT ON COLUMN public.customers.zip_code IS 'CEP do cliente para auto-preenchimento';