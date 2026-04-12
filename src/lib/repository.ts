import type { Ingredient, IngredientCategory, MealPlan, MealType, Recipe, ShoppingItem } from "@/types";

// ─── Repository interface ────────────────────────────────────────────────────
// All data access goes through this interface.
// The active implementation is selected at startup based on NEXT_PUBLIC_USE_MOCK.

export interface Repository {
  ingredients: {
    list(): Promise<Ingredient[]>;
    create(data: { name: string; category?: IngredientCategory | null; in_stock?: boolean }): Promise<Ingredient>;
    update(id: string, data: Partial<{ name: string; category: IngredientCategory | null; in_stock: boolean }>): Promise<Ingredient>;
    delete(id: string): Promise<void>;
  };
  recipes: {
    list(): Promise<Recipe[]>;
    get(id: string): Promise<Recipe | null>;
    create(data: Omit<Recipe, "id" | "created_at">): Promise<Recipe>;
    update(id: string, data: Partial<Omit<Recipe, "id" | "created_at">>): Promise<Recipe>;
    delete(id: string): Promise<void>;
  };
  mealPlans: {
    list(start: string, end: string): Promise<MealPlan[]>;
    create(data: { date: string; meal_type: MealType; recipe_id: string }): Promise<MealPlan>;
    delete(id: string): Promise<void>;
  };
  shoppingItems: {
    list(): Promise<ShoppingItem[]>;
    create(data: { ingredient_id?: string | null; name: string; category?: IngredientCategory | null; checked?: boolean }): Promise<ShoppingItem>;
    update(id: string, data: Partial<{ checked: boolean }>): Promise<ShoppingItem>;
    delete(id: string): Promise<void>;
  };
}

// ─── Factory ─────────────────────────────────────────────────────────────────
// Mock mode is active when:
//   - NEXT_PUBLIC_USE_MOCK=true is explicitly set, OR
//   - NEXT_PUBLIC_SUPABASE_URL is absent (no .env.local configured yet)
// This means the app works out of the box with zero configuration.

function isMockMode(): boolean {
  return (
    process.env.NEXT_PUBLIC_USE_MOCK === "true" ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL
  );
}

function createRepository(): Repository {
  if (isMockMode()) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("./repository/mock").mockRepository;
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("./repository/supabase").supabaseRepository;
}

export const db: Repository = createRepository();
