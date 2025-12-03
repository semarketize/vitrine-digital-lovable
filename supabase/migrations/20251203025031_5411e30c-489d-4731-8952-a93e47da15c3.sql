-- Create table to track store onboarding progress
CREATE TABLE public.store_onboarding_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  tour_completed BOOLEAN DEFAULT FALSE,
  wizard_completed BOOLEAN DEFAULT FALSE,
  checklist_dismissed BOOLEAN DEFAULT FALSE,
  steps_completed JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT unique_store_onboarding UNIQUE (store_id)
);

-- Enable RLS
ALTER TABLE public.store_onboarding_progress ENABLE ROW LEVEL SECURITY;

-- Store owners can manage their own onboarding progress
CREATE POLICY "Store owners manage own onboarding progress"
ON public.store_onboarding_progress
FOR ALL
USING (EXISTS (
  SELECT 1 FROM stores
  WHERE stores.id = store_onboarding_progress.store_id
  AND stores.user_id = auth.uid()
));

-- Admins can view all onboarding progress
CREATE POLICY "Admins can view all onboarding progress"
ON public.store_onboarding_progress
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create trigger for updated_at
CREATE TRIGGER update_store_onboarding_progress_updated_at
BEFORE UPDATE ON public.store_onboarding_progress
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();