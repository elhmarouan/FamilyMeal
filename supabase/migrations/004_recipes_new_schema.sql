-- Replace single `type` (adult/child/shared) with `meal_types` array so a
-- recipe can belong to several meal slots (e.g. lunch AND dinner).
-- Add image_url, prep_time and kcal_per_serving.

-- Drop old CHECK constraint (auto-named by PostgreSQL)
ALTER TABLE public.recipes
  DROP CONSTRAINT IF EXISTS recipes_type_check;

-- Remove old column
ALTER TABLE public.recipes
  DROP COLUMN IF EXISTS type;

-- Add new columns
ALTER TABLE public.recipes
  ADD COLUMN IF NOT EXISTS image_url        text,
  ADD COLUMN IF NOT EXISTS meal_types       text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS prep_time        integer,
  ADD COLUMN IF NOT EXISTS kcal_per_serving integer;

-- Validate that every element of meal_types is a valid MealType value.
-- `<@` means "is contained by" — ensures only allowed values can be stored.
ALTER TABLE public.recipes
  ADD CONSTRAINT recipes_meal_types_check
  CHECK (meal_types <@ ARRAY['breakfast','lunch','dinner','snack']::text[]);
