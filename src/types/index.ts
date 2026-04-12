export type Unit =
  | "g"
  | "kg"
  | "ml"
  | "l"
  | "tsp"
  | "tbsp"
  | "cup"
  | "piece"
  | "bunch";

export type RecipeType = "adult" | "child" | "shared";

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export type IngredientCategory =
  | "fruits"
  | "legumes"
  | "viandes-poissons"
  | "produits-laitiers"
  | "epicerie-seche"
  | "condiments-sauces"
  | "epices-herbes"
  | "boulangerie"
  | "boissons"
  | "surgeles";

export const INGREDIENT_CATEGORIES: Record<IngredientCategory, string> = {
  "fruits": "🍎 Fruits",
  "legumes": "🥦 Légumes",
  "viandes-poissons": "🥩 Viandes & poissons",
  "produits-laitiers": "🥛 Produits laitiers & œufs",
  "epicerie-seche": "🌾 Épicerie sèche",
  "condiments-sauces": "🫙 Condiments & sauces",
  "epices-herbes": "🌿 Épices & herbes",
  "boulangerie": "🍞 Boulangerie",
  "boissons": "🥤 Boissons",
  "surgeles": "❄️ Surgelés",
};

export interface Ingredient {
  id: string;
  name: string;
  category: IngredientCategory | null;
  in_stock: boolean;
  created_at: string;
}

export interface RecipeIngredient {
  name: string;
  quantity: number;
  unit: Unit;
}

export interface Recipe {
  id: string;
  title: string;
  type: RecipeType;
  ingredients: RecipeIngredient[];
  steps: string[];
  source: string | null;
  created_at: string;
}

export interface MealPlan {
  id: string;
  date: string;
  meal_type: MealType;
  recipe_id: string;
  recipe?: Recipe;
  created_at: string;
}

export interface ShoppingItem {
  id: string;
  ingredient_id: string | null;
  name: string;
  category: IngredientCategory | null;
  checked: boolean;
  created_at: string;
}
