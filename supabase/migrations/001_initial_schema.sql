-- Ingredients: shared pantry — name, category, and whether it's available
create table if not exists public.ingredients (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  category   text check (category in (
               'fruits-legumes','viandes-poissons','produits-laitiers',
               'epicerie-seche','condiments-sauces','epices-herbes',
               'boulangerie','boissons','surgeles'
             )),
  in_stock   boolean not null default true,
  created_at timestamptz not null default now()
);

-- Recipes: adult / child / shared
create table if not exists public.recipes (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  type        text not null check (type in ('adult','child','shared')),
  ingredients jsonb not null default '[]',
  steps       jsonb not null default '[]',
  source      text,
  created_at  timestamptz not null default now()
);

-- Meal plans: one recipe per slot (date + meal_type)
create table if not exists public.meal_plans (
  id         uuid primary key default gen_random_uuid(),
  date       date not null,
  meal_type  text not null check (meal_type in ('breakfast','lunch','dinner','snack')),
  recipe_id  uuid not null references public.recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (date, meal_type)
);

-- Shopping list
create table if not exists public.shopping_items (
  id            uuid primary key default gen_random_uuid(),
  ingredient_id uuid references public.ingredients(id) on delete set null,
  name          text not null,
  category      text check (category in (
                  'fruits-legumes','viandes-poissons','produits-laitiers',
                  'epicerie-seche','condiments-sauces','epices-herbes',
                  'boulangerie','boissons','surgeles'
                )),
  checked       boolean not null default false,
  created_at    timestamptz not null default now()
);
