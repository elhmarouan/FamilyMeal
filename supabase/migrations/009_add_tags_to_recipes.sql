-- Add tags array to recipes for user-defined labels (Healthy, Cheat meal, etc.)

ALTER TABLE public.recipes ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}';
