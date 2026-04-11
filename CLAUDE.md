# FamilyMeal — Project context

## Project overview

Family meal planner POC. No authentication — single shared ingredient inventory for the whole family.

**Goal:** validate the concept (ingredient inventory + recipe management + weekly meal planning + shopping list + AI suggestions) before adding multi-family auth.

---

## Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js 15 (App Router) | `src/app/` directory, Server Components by default |
| Language | TypeScript (strict) | path alias `@/*` → `src/*` |
| Database | Supabase (PostgreSQL) | client at `src/lib/supabase.ts`, typed via `src/lib/database.types.ts` |
| AI | Anthropic API (`claude-opus-4-6`) | server-side only, route at `src/app/api/suggestions/route.ts` |
| Styling | Tailwind CSS v3 | custom `brand` orange palette in `tailwind.config.ts` |

---

## Architecture

```
src/
├── app/                      # Next.js App Router
│   ├── layout.tsx            # root layout — wraps all pages with <Navigation>
│   ├── page.tsx              # home — 4 section cards
│   ├── ingredients/page.tsx  # pantry CRUD (stub)
│   ├── recipes/page.tsx      # recipe browser/creator (stub)
│   ├── meal-plan/page.tsx    # weekly calendar (stub)
│   ├── shopping/page.tsx     # shopping list (stub)
│   └── api/
│       └── suggestions/route.ts  # POST → db.ingredients.list() → getSuggestions() → JSON
├── components/
│   └── layout/Navigation.tsx     # top nav with active-link highlight ("use client")
├── lib/
│   ├── repository.ts         # Repository interface + factory (selects mock or supabase)
│   ├── repository/
│   │   ├── mock.ts           # in-memory implementation, seed data, globalThis singleton
│   │   └── supabase.ts       # Supabase implementation
│   ├── ai.ts                 # getSuggestions() — mock hardcoded or real Anthropic call
│   ├── supabase.ts           # raw Supabase client (used only by repository/supabase.ts)
│   ├── anthropic.ts          # raw Anthropic client (used only by ai.ts)
│   └── database.types.ts     # Row/Insert/Update/Relationships types for Supabase client
└── types/
    └── index.ts              # domain types: Ingredient, Recipe, MealPlan, ShoppingItem
```

**Data flow — any feature:**
page/component → `db.<entity>.<method>()` from `src/lib/repository.ts` → mock or Supabase.

**Data flow — AI suggestions:**
`POST /api/suggestions` → `db.ingredients.list()` → `getSuggestions(ingredients)` → mock array or `claude-opus-4-6` JSON.

---

## Data model

### `ingredients`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | gen_random_uuid() |
| name | text | |
| in_stock | boolean | default true — présent dans le frigo/placard |
| created_at | timestamptz | |

No quantity or unit — the family just tracks whether an ingredient is available or not.

### `recipes`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| title | text | |
| type | text | enum: adult/child/shared |
| ingredients | jsonb | array of `{ name, quantity, unit }` |
| steps | jsonb | array of strings |
| source | text nullable | e.g. "AI", URL, or manual |
| created_at | timestamptz | |

### `meal_plans`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| date | date | |
| meal_type | text | enum: breakfast/lunch/dinner/snack |
| recipe_id | uuid FK | → recipes(id) ON DELETE CASCADE |
| created_at | timestamptz | |
| UNIQUE | (date, meal_type) | one recipe per slot |

### `shopping_items`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| name | text | |
| quantity | numeric(10,2) | ≥ 0 |
| unit | text | same enum as ingredients |
| checked | boolean | default false |
| created_at | timestamptz | |

---

## Key files

- `src/types/index.ts` — domain types (`Ingredient`, `Recipe`, `MealPlan`, `ShoppingItem`, `Unit`, `RecipeType`, `MealType`)
- `src/lib/repository.ts` — `Repository` interface + `db` export (the entry point for all data access)
- `src/lib/repository/mock.ts` — in-memory store with seed data
- `src/lib/repository/supabase.ts` — Supabase implementation
- `src/lib/ai.ts` — `getSuggestions()` (mock or real)
- `src/lib/database.types.ts` — Supabase Row/Insert/Update/Relationships types (keep in sync with migrations)
- `src/lib/supabase.ts` — raw Supabase client (internal, not used directly by features)
- `src/lib/anthropic.ts` — raw Anthropic client (internal, not used directly by features)
- `src/app/api/suggestions/route.ts` — AI suggestions API route
- `supabase/migrations/001_initial_schema.sql` — initial schema with CHECK constraints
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

## Conventions

- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ANTHROPIC_API_KEY` (copy `.env.local.example` → `.env.local`)
- DB column naming: `snake_case`; TypeScript type fields mirror DB columns exactly
- `"use client"` only where needed (interactivity / hooks); prefer Server Components
- AI calls are always server-side (API routes), never in Client Components
- Always update `src/lib/database.types.ts` when the SQL schema changes
- `source` on `Recipe` is `string | null` (not `undefined`) to match the DB nullable column
