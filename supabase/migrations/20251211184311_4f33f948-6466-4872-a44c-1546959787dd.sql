-- Add internal notes column to orders table for store owner observations
ALTER TABLE public.orders ADD COLUMN internal_notes text;