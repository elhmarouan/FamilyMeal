-- Add cuisine specialty field to recipes.

ALTER TABLE public.recipes
  ADD COLUMN IF NOT EXISTS cuisine text;

ALTER TABLE public.recipes
  DROP CONSTRAINT IF EXISTS recipes_cuisine_check;

ALTER TABLE public.recipes
  ADD CONSTRAINT recipes_cuisine_check
  CHECK (
    cuisine IS NULL OR cuisine IN (
      'marocaine', 'francaise', 'italienne', 'libanaise',
      'asiatique', 'japonaise', 'indienne', 'mexicaine',
      'espagnole', 'grecque', 'americaine', 'turque',
      'antillaise', 'autres'
    )
  );
