-- Create customer_content_preferences table for storing user interest preferences
CREATE TABLE public.customer_content_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID NOT NULL UNIQUE,
  preferred_categories TEXT[] DEFAULT '{}',
  onboarding_complete BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.customer_content_preferences ENABLE ROW LEVEL SECURITY;

-- Create policies for customer access
CREATE POLICY "Users can view their own preferences" 
ON public.customer_content_preferences 
FOR SELECT 
USING (auth.uid() = customer_id);

CREATE POLICY "Users can create their own preferences" 
ON public.customer_content_preferences 
FOR INSERT 
WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Users can update their own preferences" 
ON public.customer_content_preferences 
FOR UPDATE 
USING (auth.uid() = customer_id);

-- Create trigger for automatic timestamp updates (reuse existing function if available)
CREATE OR REPLACE TRIGGER update_customer_content_preferences_updated_at
BEFORE UPDATE ON public.customer_content_preferences
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add index for faster lookups
CREATE INDEX idx_customer_content_preferences_customer_id ON public.customer_content_preferences(customer_id);