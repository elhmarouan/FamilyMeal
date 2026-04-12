# FamilyMeal — Project context

## Project overview

Family meal planner POC. No authentication — single shared ingredient inventory for the whole family.

**Goal:** validate the concept (ingredient inventory + recipe management + weekly meal planning + shopping list + AI suggestions) before adding multi-family auth.

**Production URL:** https://family-meal-five.vercel.app
**Supabase project:** `mfqnwqzprrdqkkawvdds` (region: eu-west-3)

---

## Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js 15 (App Router) | `src/app/` directory, Server Components by default |
| Language | TypeScript (strict) | path alias `@/*` → `src/*` |
| Database | Supabase (PostgreSQL) | client at `src/lib/supabase.ts`, typed via `src/lib/database.types.ts` |
| AI | Anthropic API (`claude-opus-4-6`) | server-side only, route at `src/app/api/suggestions/route.ts` |
| Styling | Tailwind CSS v3 | custom `brand` orange palette in `tailwind.config.ts` |
| Deploy | Vercel | project slug `family-meal`, linked via `.vercel/` |

---

## Architecture

```
src/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # root layout — wraps all pages with <Navigation>
│   ├── page.tsx                  # home — 4 section cards with live stock counts
│   ├── ingredients/
│   │   ├── page.tsx              # pantry CRUD — renders <IngredientList>
│   │   └── actions.ts            # createIngredient, updateIngredient, deleteIngredient, toggleIngredient
│   ├── recipes/
│   │   ├── page.tsx              # recipe list — renders <RecipeList>
│   │   └── actions.ts            # createRecipe, deleteRecipe
│   ├── meal-plan/page.tsx        # stub — "bientôt disponible"
│   ├── shopping/
│   │   ├── page.tsx              # shopping list — renders <ShoppingList>
│   │   └── actions.ts            # generateShoppingList, toggleShoppingItem, deleteShoppingItem, syncCheckedToStock
│   └── api/
│       └── suggestions/route.ts  # POST → db.ingredients.list() → getSuggestions() → JSON
├── components/
│   ├── layout/
│   │   └── Navigation.tsx        # top nav (desktop) + bottom tab bar (mobile), "use client"
│   ├── ingredients/
│   │   └── IngredientList.tsx    # full CRUD table with filters, inline forms, stock toggle, "use client"
│   ├── recipes/
│   │   └── RecipeList.tsx        # card grid + per-category filters + add form, "use client"
│   └── shopping/
│       └── ShoppingList.tsx      # shopping list with category grouping + sync-to-stock, "use client"
├── lib/
│   ├── repository.ts             # Repository interface + factory (selects mock or supabase)
│   ├── repository/
│   │   ├── mock.ts               # in-memory implementation, seed data, globalThis singleton
│   │   └── supabase.ts           # Supabase implementation
│   ├── ai.ts                     # getSuggestions() — mock hardcoded or real Anthropic call
│   ├── supabase.ts               # raw Supabase client — lazy singleton via getSupabaseClient()
│   ├── anthropic.ts              # raw Anthropic client (used only by ai.ts)
│   └── database.types.ts         # Row/Insert/Update/Relationships types for Supabase client
└── types/
    └── index.ts                  # domain types + INGREDIENT_CATEGORIES + MEAL_TYPE_LABELS constants
```

**Data flow — any feature:**
page/component → `db.<entity>.<method>()` from `src/lib/repository.ts` → mock or Supabase.

**Data flow — AI suggestions:**
`POST /api/suggestions` → `db.ingredients.list()` → `getSuggestions(ingredients)` → mock array or `claude-opus-4-6` JSON.

---

## Features built

### Ingredients (`/ingredients`)
- Full CRUD: inline add form, inline edit, delete, stock toggle
- Category assignment on create/edit (9 categories, see below)
- Grouped view when "Toutes catégories" filter is active: ingredients grouped by category
- Stock filter pills: Tous / En stock / Épuisés
- Category filter pills: one per category actually used in the list
- "Générer la liste de courses" button (visible when out-of-stock items exist) — redirects to `/shopping` after creation
- Mobile-first: icon-only edit/delete buttons, collapsible form row (colSpan=3), horizontally scrollable filter pills

### Shopping list (`/shopping`)
- Generated from out-of-stock ingredients (deduplication: skips items already in list)
- Category grouping, same 9 categories
- Check/uncheck items
- Delete individual items
- "Valider les achats" button: marks checked items as `in_stock=true` on the ingredient, removes them from the shopping list

### Recipes (`/recipes`)
- Recipe card grid: image (or colored gradient placeholder), title, meal type badges, prep time, kcal, ingredient count
- Filter pills: Toutes / ☀️ Petit-déj / 🍽️ Déjeuner / 🌙 Dîner / 🍎 Snack
- "Nouvelle recette" button opens an inline creation form
- Form fields: title (required), meal types (multi-select toggles, required), image URL, prep time (min), kcal/portion, ingredients (dynamic rows: name + qty + unit), steps (dynamic ordered list)
- A recipe can belong to multiple meal types (e.g., lunch AND dinner)
- Delete button visible on card hover
- Optimistic delete + `router.refresh()` after create to re-fetch server data

### Home (`/`)
- 4 section cards (Ingrédients, Recettes, Planning, Courses)
- Live stock badge on the Ingrédients card: shows in_stock / out-of-stock counts

### Navigation
- Desktop: horizontal top nav with active pill
- Mobile: fixed bottom tab bar with 5 emoji-labeled tabs
- Root layout adds `pb-24 md:pb-8` to reserve space for the mobile bottom bar

### AI suggestions (`POST /api/suggestions`)
- Uses all `in_stock` ingredients from the pantry
- Returns 3 recipe suggestions (mock or real `claude-opus-4-6`)
- Requires `ANTHROPIC_API_KEY` on Vercel to activate real mode

---

## Data model

### `ingredients`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | gen_random_uuid() |
| name | text | |
| category | text nullable | CHECK: see 9 categories below |
| in_stock | boolean | default true |
| created_at | timestamptz | |

### `recipes`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| title | text | |
| meal_types | text[] | CHECK: subset of breakfast/lunch/dinner/snack; default `{}` |
| image_url | text nullable | external URL; app uses `<Image unoptimized>` for POC |
| prep_time | integer nullable | minutes |
| kcal_per_serving | integer nullable | |
| ingredients | jsonb | array of `{ name, quantity, unit }` |
| steps | jsonb | array of strings |
| source | text nullable | "manual", "AI", etc. |
| created_at | timestamptz | |

### `meal_plans`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| date | date | |
| meal_type | text | CHECK: breakfast / lunch / dinner / snack |
| recipe_id | uuid FK | → recipes(id) ON DELETE CASCADE |
| created_at | timestamptz | |
| UNIQUE | (date, meal_type) | one recipe per slot |

### `shopping_items`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| ingredient_id | uuid FK nullable | → ingredients(id) ON DELETE SET NULL |
| name | text | |
| category | text nullable | CHECK: same 9 categories as ingredients |
| checked | boolean | default false |
| created_at | timestamptz | |

Note: `quantity` and `unit` columns were removed in migration `002_fix_shopping_items.sql` — the app does not track quantities.

### Ingredient categories

| Key | Label |
|---|---|
| `fruits` | Fruits |
| `legumes` | Légumes |
| `viandes-poissons` | Viandes & poissons |
| `produits-laitiers` | Produits laitiers & œufs |
| `epicerie-seche` | Épicerie sèche (inclut conserves, légumineuses, pâtes…) |
| `condiments-sauces` | Condiments & sauces (inclut sauces cuisinées, ketchup, moutarde…) |
| `epices-herbes` | Épices & herbes |
| `boulangerie` | Boulangerie |
| `boissons` | Boissons |
| `surgeles` | Surgelés |

---

## Key files

- `src/types/index.ts` — domain types + `INGREDIENT_CATEGORIES` + `MEAL_TYPE_LABELS` constants
- `src/lib/repository.ts` — `Repository` interface + `db` export (entry point for all data access)
- `src/lib/repository/mock.ts` — in-memory store with seed data (6 ingredients, 3 recipes, 2 meal plans, 2 shopping items)
- `src/lib/repository/supabase.ts` — Supabase implementation
- `src/lib/ai.ts` — `getSuggestions()` (mock or real)
- `src/lib/database.types.ts` — Supabase Row/Insert/Update types (keep in sync with migrations)
- `src/lib/supabase.ts` — raw Supabase client, lazy singleton via `getSupabaseClient()`
- `src/lib/anthropic.ts` — raw Anthropic client (internal)
- `src/app/api/suggestions/route.ts` — AI suggestions API route
- `src/app/ingredients/actions.ts` — ingredient server actions
- `src/app/recipes/actions.ts` — recipe server actions (createRecipe, deleteRecipe)
- `src/app/shopping/actions.ts` — shopping list server actions
- `src/components/recipes/RecipeList.tsx` — recipe card grid with filters and inline add form
- `supabase/migrations/001_initial_schema.sql` — initial schema
- `supabase/migrations/002_fix_shopping_items.sql` — drops quantity/unit, adds ingredient_id + category
- `supabase/migrations/003_split_fruits_legumes.sql` — splits `fruits-legumes` into `fruits` + `legumes`
- `supabase/migrations/004_recipes_new_schema.sql` — drops `type`, adds meal_types/image_url/prep_time/kcal_per_serving
- `.env.local.example` — template for environment variables
- `.env.mock` — one-liner to enable mock mode (`cp .env.mock .env.local`)

---

## Local / mock mode

The app can run fully in-memory — no Supabase, no Anthropic account needed.

### How to enable

**The app runs in mock mode automatically if no `.env.local` is present.** Just `npm run dev` — no configuration needed.

To force mock mode explicitly (e.g. when `.env.local` exists but you still want mock):
```bash
# Add to .env.local
NEXT_PUBLIC_USE_MOCK=true
```

To switch to real services, set all three vars in `.env.local` and remove `NEXT_PUBLIC_USE_MOCK` (or set it to `false`).

### How it works

| Layer | Mock | Real |
|---|---|---|
| Data | In-process arrays, survive hot-reload via `globalThis.__mockStore` | Supabase PostgreSQL |
| AI | 3 hardcoded recipe suggestions, 600 ms artificial delay | Anthropic `claude-opus-4-6` |
| Entry point | `src/lib/repository/mock.ts` | `src/lib/repository/supabase.ts` |

**Mock mode activates when:** `NEXT_PUBLIC_USE_MOCK=true` OR `NEXT_PUBLIC_SUPABASE_URL` is absent (DB) / `ANTHROPIC_API_KEY` is absent (AI). The app works out of the box with zero configuration.

### Rules

- **All data access goes through `db` from `src/lib/repository.ts`** — never import the Supabase client or the mock store directly in pages/components.
- **All AI calls go through `getSuggestions()` from `src/lib/ai.ts`** — never instantiate `anthropic` outside that file.
- The Supabase client (`src/lib/supabase.ts`) is a **lazy singleton** via `getSupabaseClient()` — `createClient` is only called on first use, never at module load time. This is critical: webpack bundles both repository implementations statically, so a top-level `createClient()` call would throw even in mock mode. Never export an eagerly-instantiated Supabase client.
- Mock data resets on process restart (not on hot-reload). This is intentional for the POC.
- When adding a new repository method, add it to: (1) the `Repository` interface, (2) `mock.ts`, (3) `supabase.ts` — all three, always.

---

## Workflow

- **Never commit** unless the user explicitly asks for it.

---

## Conventions

- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ANTHROPIC_API_KEY` (copy `.env.local.example` → `.env.local`)
- DB column naming: `snake_case`; TypeScript type fields mirror DB columns exactly
- `"use client"` only where needed (interactivity / hooks); prefer Server Components
- AI calls are always server-side (API routes), never in Client Components
- Always update `src/lib/database.types.ts` when the SQL schema changes
- `source` on `Recipe` is `string | null` (not `undefined`) to match the DB nullable column
- Server actions that navigate after writes use `redirect()` from `next/navigation` (not `router.push` from the client) to guarantee navigation only happens after all DB writes complete
- Navigation between pages from server actions: use `redirect()` — never `router.push()` from a client callback wrapping a server action
