-- Add 'dessert' as a valid meal type in recipes and meal_plans.

-- recipes.meal_types: drop old constraint, add new one with 'dessert'
ALTER TABLE public.recipes
  DROP CONSTRAINT IF EXISTS recipes_meal_types_check;

ALTER TABLE public.recipes
  ADD CONSTRAINT recipes_meal_types_check
  CHECK (meal_types <@ ARRAY['breakfast','lunch','dinner','snack','dessert']::text[]);

-- meal_plans.meal_type: drop old constraint, add new one with 'dessert'
ALTER TABLE public.meal_plans
  DROP CONSTRAINT IF EXISTS meal_plans_meal_type_check;

ALTER TABLE public.meal_plans
  ADD CONSTRAINT meal_plans_meal_type_check
  CHECK (meal_type IN ('breakfast','lunch','dinner','snack','dessert'));
