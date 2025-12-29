-- Add configurable CTA button fields to marketplace_store_profiles
ALTER TABLE marketplace_store_profiles
ADD COLUMN IF NOT EXISTS cta_button_label text DEFAULT 'Ver Vitrine',
ADD COLUMN IF NOT EXISTS cta_button_url text DEFAULT NULL,
ADD COLUMN IF NOT EXISTS show_cta_button boolean DEFAULT true;