-- Rework shopping_items: link to ingredients, drop quantity/unit
alter table public.shopping_items
  drop column if exists quantity,
  drop column if exists unit,
  add column if not exists ingredient_id uuid references public.ingredients(id) on delete set null,
  add column if not exists category text check (category in (
    'fruits-legumes','viandes-poissons','produits-laitiers',
    'epicerie-seche','condiments-sauces','epices-herbes',
    'boulangerie','boissons','surgeles'
  ));
