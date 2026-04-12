-- Add free-text notes field to recipes (description, YouTube/Instagram links, etc.)

ALTER TABLE public.recipes ADD COLUMN IF NOT EXISTS notes text;
