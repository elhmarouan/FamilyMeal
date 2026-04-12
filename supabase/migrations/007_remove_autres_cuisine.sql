-- Remove 'autres' from cuisine check constraint and clear existing values.

UPDATE public.recipes SET cuisine = NULL WHERE cuisine = 'autres';

ALTER TABLE public.recipes
  DROP CONSTRAINT IF EXISTS recipes_cuisine_check;

ALTER TABLE public.recipes
  ADD CONSTRAINT recipes_cuisine_check
  CHECK (
    cuisine IS NULL OR cuisine IN (
      'marocaine', 'francaise', 'italienne', 'libanaise',
      'asiatique', 'japonaise', 'indienne', 'mexicaine',
      'espagnole', 'grecque', 'americaine', 'turque',
      'antillaise'
    )
  );
