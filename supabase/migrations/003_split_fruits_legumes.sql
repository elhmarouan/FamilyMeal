-- Split 'fruits-legumes' into separate 'fruits' and 'legumes' categories.
-- Existing rows categorised as 'fruits-legumes' are reset to NULL so users
-- can re-assign them individually in the app.

UPDATE public.ingredients
  SET category = NULL
  WHERE category = 'fruits-legumes';

UPDATE public.shopping_items
  SET category = NULL
  WHERE category = 'fruits-legumes';

-- Drop the old CHECK constraints (auto-named by PostgreSQL)
ALTER TABLE public.ingredients
  DROP CONSTRAINT IF EXISTS ingredients_category_check;

ALTER TABLE public.shopping_items
  DROP CONSTRAINT IF EXISTS shopping_items_category_check;

-- Re-add constraints with the two new categories
ALTER TABLE public.ingredients
  ADD CONSTRAINT ingredients_category_check
  CHECK (category IN (
    'fruits','legumes','viandes-poissons','produits-laitiers',
    'epicerie-seche','condiments-sauces','epices-herbes',
    'boulangerie','boissons','surgeles'
  ));

ALTER TABLE public.shopping_items
  ADD CONSTRAINT shopping_items_category_check
  CHECK (category IN (
    'fruits','legumes','viandes-poissons','produits-laitiers',
    'epicerie-seche','condiments-sauces','epices-herbes',
    'boulangerie','boissons','surgeles'
  ));
