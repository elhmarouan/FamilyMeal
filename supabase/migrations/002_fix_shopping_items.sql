-- shopping_items: drop quantity/unit (unused), add ingredient_id FK and category
alter table public.shopping_items
  drop column if exists quantity,
  drop column if exists unit;

alter table public.shopping_items
  add column if not exists ingredient_id uuid references public.ingredients(id) on delete set null,
  add column if not exists category text check (category in (
    'fruits-legumes','viandes-poissons','produits-laitiers',
    'epicerie-seche','condiments-sauces','epices-herbes',
    'boulangerie','boissons','surgeles'
  ));
