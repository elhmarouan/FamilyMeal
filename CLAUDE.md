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
│   ├── login/
│   │   ├── page.tsx              # login page — renders <LoginForm>
│   │   └── LoginForm.tsx         # password form with error state, "use client"
│   ├── ingredients/
│   │   ├── page.tsx              # pantry CRUD — renders <IngredientList>
│   │   └── actions.ts            # createIngredient, updateIngredient, deleteIngredient, toggleIngredient
│   ├── recipes/
│   │   ├── page.tsx              # recipe list — renders <RecipeList>
│   │   ├── [id]/page.tsx         # recipe detail — renders <RecipeDetail>
│   │   ├── generate/page.tsx     # AI recipe generator — renders <RecipeGenerator>
│   │   └── actions.ts            # createRecipe (returns Recipe), updateRecipe, deleteRecipe
│   ├── meal-plan/
│   │   ├── page.tsx              # weekly planner — renders <WeeklyPlanner>
│   │   └── actions.ts            # getMealPlansForWeek, addMealPlan, removeMealPlan
│   ├── shopping/
│   │   ├── page.tsx              # shopping list — renders <ShoppingList>
│   │   └── actions.ts            # generateShoppingList, addShoppingItem, toggleShoppingItem, deleteShoppingItem, clearShoppingList, syncCheckedToStock
│   └── api/
│       ├── login/route.ts            # POST → validates FAMILY_PASSWORD → sets httpOnly cookie
│       ├── logout/route.ts           # POST → clears auth cookie
│       ├── suggestions/route.ts      # POST → db.ingredients.list() → getSuggestions() → JSON
│       └── generate-recipe/route.ts  # POST → generateRecipe(criteria + stock) → JSON
├── components/
│   ├── layout/
│   │   └── Navigation.tsx        # top nav (desktop) + bottom tab bar (mobile) + logout, "use client"
│   ├── ingredients/
│   │   └── IngredientList.tsx    # full CRUD table with filters, inline forms, stock toggle, "use client"
│   ├── recipes/
│   │   ├── RecipeList.tsx        # card grid + multi-filter + add form + "Générer avec IA" button, "use client"
│   │   ├── RecipeDetail.tsx      # recipe detail view + inline edit form, "use client"
│   │   ├── RecipeGenerator.tsx   # AI recipe generator: criteria form + preview + save, "use client"
│   │   └── TagInput.tsx          # tag editor with autocomplete suggestions, "use client"
│   ├── meal-plan/
│   │   └── WeeklyPlanner.tsx     # weekly calendar grid + recipe picker modal, "use client"
│   └── shopping/
│       └── ShoppingList.tsx      # shopping list with category grouping + sync-to-stock, "use client"
├── lib/
│   ├── repository.ts             # Repository interface + factory (selects mock or supabase)
│   ├── repository/
│   │   ├── mock.ts               # in-memory implementation, seed data, globalThis singleton
│   │   └── supabase.ts           # Supabase implementation
│   ├── ai.ts                     # getSuggestions() + generateRecipe(criteria) — mock or real Anthropic call
│   ├── supabase.ts               # raw Supabase client — lazy singleton via getSupabaseClient()
│   ├── anthropic.ts              # raw Anthropic client (used only by ai.ts)
│   └── database.types.ts         # Row/Insert/Update/Relationships types for Supabase client
└── types/
    └── index.ts                  # domain types + INGREDIENT_CATEGORIES + MEAL_TYPE_LABELS + CUISINE_LABELS constants
```

**Data flow — any feature:**
page/component → `db.<entity>.<method>()` from `src/lib/repository.ts` → mock or Supabase.

**Data flow — AI suggestions:**
`POST /api/suggestions` → `db.ingredients.list()` → `getSuggestions(ingredients)` → mock array or `claude-opus-4-6` JSON.

**Data flow — AI recipe generation:**
`POST /api/generate-recipe` (criteria from client) → `db.ingredients.list()` (in-stock names injected) → `generateRecipe(criteria)` → sanitized recipe JSON → client previews → `createRecipe()` server action → redirect to `/recipes/[newId]`.

---

## Features built

### Authentication (`/login`)
- Cookie-based password protection — all pages are gated behind a single family password
- `/api/login` validates the password against `FAMILY_PASSWORD` env var and sets an httpOnly cookie (`family_auth`) valid for 30 days
- `/api/logout` clears the cookie; logout button is visible in the navigation
- Middleware (or layout check) redirects unauthenticated users to `/login`

### Home (`/`)
- 4 section cards (Ingrédients, Recettes, Planning, Courses)
- Live stock badges on the Ingrédients card: shows in_stock / out-of-stock counts
- Live badges on the Courses card: items to buy / items already bought

### Ingredients (`/ingredients`)
- Header stats: count of in-stock vs. out-of-stock ingredients
- Full CRUD: inline add form, inline edit, delete, stock toggle
- Category assignment on create/edit (10 categories, see below)
- Grouped view when "Toutes catégories" filter is active: ingredients grouped by category with section headers
- Stock filter pills: Tous / En stock / Épuisés
- Category filter pills: one per category actually used in the list + "X sans catégorie" indicator
- "Générer la liste de courses" button (visible when out-of-stock items exist) — redirects to `/shopping` after creation
- Mobile-first: icon-only edit/delete buttons, collapsible form row, horizontally scrollable filter pills

### Recipes (`/recipes`)
- Card grid: image (or colored gradient placeholder), title, meal type + cuisine badges, tags, prep time, kcal, ingredient count, stock status badge ("X manquant(s)" in red or "Prêt ✓" in green)
- Filter pills row 1 — meal type: Toutes / ☀️ Petit-déj / 🍽️ Déjeuner / 🌙 Dîner / 🍎 Snack / 🍰 Dessert
- Filter pills row 2 — cuisine: Toutes spécialités + individual cuisine types (13 cuisines)
- Filter pills row 3 — tags: multi-select pills from existing tags + "Effacer" to reset
- "Réalisable maintenant" filter pill: shows only recipes where all ingredients are in stock
- Search bar: full-text filter on recipe titles
- "Nouvelle recette" button opens an inline creation form with all fields
- Form fields: title (required), meal types (multi-select, required), cuisine, image URL, prep time, kcal, ingredients (dynamic rows: name + qty + unit, with pantry autocomplete), steps (dynamic ordered list), tags (`<TagInput>`), notes
- Delete button visible on card hover
- Click on a card navigates to the recipe detail page

### Recipe generation with AI (`/recipes/generate`)
- Dedicated page accessed via the "Générer avec IA" button on `/recipes` (next to "Nouvelle recette")
- Criteria form: meal types (multi-select pills), cuisine (select), tags (`<TagInput>` with autocomplete from existing tags), free-form prompt, max prep time, max kcal/portion, checkbox "Utiliser uniquement les ingrédients en stock"
- In-stock ingredient names are automatically injected server-side (always sent to the model as either a hard constraint when `useStockOnly` is checked, or a preference otherwise)
- The model is asked to return strict JSON; the API route sanitizes the response (validates `meal_types`, `cuisine`, `unit` against allowed enums, coerces invalid values to safe defaults, merges user-supplied tags with model tags)
- After generation: preview card shows the full recipe (badges, prep time/kcal, ingredient list with stock indicators, numbered steps, notes)
- Actions on preview: "Sauvegarder cette recette" (creates the recipe with `source: "AI"` then redirects to `/recipes/[newId]`), "Régénérer" (relaunches with same criteria), "Modifier les critères" (back to form)
- Mock mode returns a hardcoded Moroccan chicken tajine with 800 ms latency

### Recipe detail (`/recipes/[id]`)
- Full recipe view: image/gradient, title, badges (meal types, cuisine, tags), prep time, kcal
- Notes section with auto-linked URLs
- Ingredients list with per-ingredient stock badge (En stock / Épuisé) based on current pantry
- Numbered preparation steps with gradient circle badges
- "Éditer" button toggles an inline edit form with all fields (mirrors the creation form)

### Meal plan (`/meal-plan`)
- Weekly calendar grid: 7 days × 5 meal types (☀️ Petit-déj / 🍽️ Déjeuner / 🌙 Dîner / 🍎 Snack / 🍰 Dessert)
- Week navigation: Previous / Next week buttons + "Semaine actuelle" indicator
- Slots: empty cells are dashed-border and clickable; filled cells show recipe image + title overlay + remove button on hover
- Past date slots are read-only (grayed out)
- Recipe picker modal (bottom sheet on mobile, centered on desktop): search filtered by meal type, recipe list with thumbnail + meta, click to assign
- Horizontal scroll on mobile for the calendar grid
- Dates formatted in French

### Shopping list (`/shopping`)
- Header stats: items to buy / items already bought
- "Rafraîchir" button: regenerate list from out-of-stock ingredients (deduplication: skips items already in list)
- "Vider la liste" button: clears all items
- "Mettre en stock (X)" button: marks checked items as `in_stock=true` on the ingredient and removes them from the list
- Manual add: text input with pantry autocomplete (keyboard navigation: ↑↓ to highlight, Enter to select) + category dropdown + plus button
- Status filter pills: Tous / À acheter / Achetés
- Category grouping when viewing all items
- Shopping rows: large tap-friendly checkbox, item name (strikethrough when checked), delete button
- Empty state links back to `/ingredients` to generate the list

### Navigation
- Desktop: sticky top bar with logo, nav links (active pill), logout button
- Mobile: top bar with logo + logout, fixed bottom tab bar with 5 icon-labeled tabs
- Root layout adds bottom padding to reserve space for the mobile bottom bar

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
| meal_types | text[] | CHECK: subset of breakfast/lunch/dinner/snack/dessert; default `{}` |
| cuisine | text nullable | CHECK: see 13 cuisine types below |
| image_url | text nullable | external URL; app uses `<Image unoptimized>` for POC |
| prep_time | integer nullable | minutes |
| kcal_per_serving | integer nullable | |
| ingredients | jsonb | array of `{ name, quantity, unit }` |
| steps | jsonb | array of strings |
| tags | text[] | free-form labels; default `{}` |
| notes | text nullable | free-form text with auto-linked URLs |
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
| `fruits` | 🍎 Fruits |
| `legumes` | 🥦 Légumes |
| `viandes-poissons` | 🥩 Viandes & poissons |
| `produits-laitiers` | 🥛 Produits laitiers & œufs |
| `epicerie-seche` | 🌾 Épicerie sèche (conserves, légumineuses, pâtes…) |
| `condiments-sauces` | 🫙 Condiments & sauces (ketchup, moutarde, sauces cuisinées…) |
| `epices-herbes` | 🌿 Épices & herbes |
| `boulangerie` | 🍞 Boulangerie |
| `boissons` | 🥤 Boissons |
| `surgeles` | ❄️ Surgelés |

### Cuisine types

| Key | Label |
|---|---|
| `marocaine` | 🇲🇦 Marocaine |
| `francaise` | 🇫🇷 Française |
| `italienne` | 🇮🇹 Italienne |
| `libanaise` | 🇱🇧 Libanaise |
| `asiatique` | 🥢 Asiatique |
| `japonaise` | 🍱 Japonaise |
| `indienne` | 🇮🇳 Indienne |
| `mexicaine` | 🌮 Mexicaine |
| `espagnole` | 🇪🇸 Espagnole |
| `grecque` | 🇬🇷 Grecque |
| `americaine` | 🍔 Américaine |
| `turque` | 🇹🇷 Turque |
| `antillaise` | 🌴 Antillaise |

---

## Key files

- `src/types/index.ts` — domain types + `INGREDIENT_CATEGORIES` + `MEAL_TYPE_LABELS` + `CUISINE_LABELS` constants
- `src/lib/repository.ts` — `Repository` interface + `db` export (entry point for all data access)
- `src/lib/repository/mock.ts` — in-memory store with seed data (6 ingredients, 3 recipes, 2 meal plans, 2 shopping items)
- `src/lib/repository/supabase.ts` — Supabase implementation
- `src/lib/ai.ts` — `getSuggestions()` + `generateRecipe(criteria)` (mock or real Anthropic)
- `src/lib/database.types.ts` — Supabase Row/Insert/Update types (keep in sync with migrations)
- `src/lib/supabase.ts` — raw Supabase client, lazy singleton via `getSupabaseClient()`
- `src/lib/anthropic.ts` — raw Anthropic client (internal)
- `src/app/api/login/route.ts` — password auth: validates `FAMILY_PASSWORD`, sets httpOnly cookie
- `src/app/api/logout/route.ts` — clears auth cookie
- `src/app/api/suggestions/route.ts` — AI suggestions API route
- `src/app/api/generate-recipe/route.ts` — AI recipe generation API route (sanitizes criteria + model output)
- `src/app/recipes/generate/page.tsx` — server component for the AI generator page (loads ingredients + tags)
- `src/components/recipes/RecipeGenerator.tsx` — criteria form + generated recipe preview + save flow
- `src/app/ingredients/actions.ts` — ingredient server actions
- `src/app/recipes/actions.ts` — recipe server actions (`createRecipe` returns the created `Recipe`, `updateRecipe`, `deleteRecipe`)
- `src/app/meal-plan/actions.ts` — meal plan server actions (getMealPlansForWeek, addMealPlan, removeMealPlan)
- `src/app/shopping/actions.ts` — shopping list server actions
- `src/components/recipes/RecipeList.tsx` — recipe card grid with multi-filter and inline add form
- `src/components/recipes/RecipeDetail.tsx` — recipe detail view + inline edit form
- `src/components/recipes/TagInput.tsx` — tag editor with autocomplete
- `src/components/meal-plan/WeeklyPlanner.tsx` — weekly calendar grid with recipe picker modal
- `supabase/migrations/001_initial_schema.sql` — initial schema
- `supabase/migrations/002_fix_shopping_items.sql` — drops quantity/unit, adds ingredient_id + category
- `supabase/migrations/003_split_fruits_legumes.sql` — splits `fruits-legumes` into `fruits` + `legumes`
- `supabase/migrations/004_recipes_new_schema.sql` — drops `type`, adds meal_types/image_url/prep_time/kcal_per_serving
- `supabase/migrations/005_add_dessert_meal_type.sql` — adds `dessert` to meal_types CHECK constraint
- `supabase/migrations/006_add_cuisine_to_recipes.sql` — adds `cuisine` column with 13-value CHECK
- `supabase/migrations/007_remove_autres_cuisine.sql` — removes deprecated `autres` cuisine value
- `supabase/migrations/008_add_notes_to_recipes.sql` — adds `notes` text nullable column
- `supabase/migrations/009_add_tags_to_recipes.sql` — adds `tags` text[] column with default `{}`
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
- **Always update this file** after any change to the project: new feature, new page, new component, new migration, new API route, schema change, or convention change. The goal is that CLAUDE.md always reflects the current state of the codebase.

---

## Conventions

- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ANTHROPIC_API_KEY` (copy `.env.local.example` → `.env.local`)
- DB column naming: `snake_case`; TypeScript type fields mirror DB columns exactly
- `"use client"` only where needed (interactivity / hooks); prefer Server Components
- AI calls are always server-side (API routes), never in Client Components
- Always update `src/lib/database.types.ts` when the SQL schema changes
- `source`, `cuisine`, `notes` on `Recipe` are `string | null` (not `undefined`) to match the DB nullable columns
- `tags` on `Recipe` is `string[]` (never null — default `{}` in DB)
- Server actions that navigate after writes use `redirect()` from `next/navigation` (not `router.push` from the client) to guarantee navigation only happens after all DB writes complete
- Navigation between pages from server actions: use `redirect()` — never `router.push()` from a client callback wrapping a server action
