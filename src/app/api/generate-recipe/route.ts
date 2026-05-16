import { generateRecipe, type RecipeGenerationCriteria } from "@/lib/ai";
import { db } from "@/lib/repository";
import { NextResponse } from "next/server";
import type { CuisineType, MealType } from "@/types";
import { CUISINE_LABELS, MEAL_TYPE_LABELS } from "@/types";

function parseCriteria(body: unknown): RecipeGenerationCriteria {
  const b = (body ?? {}) as Record<string, unknown>;

  const cuisineRaw = typeof b.cuisine === "string" ? b.cuisine : null;
  const cuisine: CuisineType | null =
    cuisineRaw && cuisineRaw in CUISINE_LABELS ? (cuisineRaw as CuisineType) : null;

  const mealTypesRaw = Array.isArray(b.mealTypes) ? b.mealTypes : [];
  const mealTypes: MealType[] = mealTypesRaw.filter(
    (m): m is MealType => typeof m === "string" && m in MEAL_TYPE_LABELS
  );

  const tagsRaw = Array.isArray(b.tags) ? b.tags : [];
  const tags = tagsRaw
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  const freeformPrompt = typeof b.freeformPrompt === "string" ? b.freeformPrompt : "";
  const maxPrepTime =
    typeof b.maxPrepTime === "number" && b.maxPrepTime > 0 ? Math.round(b.maxPrepTime) : null;
  const maxKcal =
    typeof b.maxKcal === "number" && b.maxKcal > 0 ? Math.round(b.maxKcal) : null;
  const useStockOnly = b.useStockOnly === true;

  return {
    cuisine,
    mealTypes,
    tags,
    freeformPrompt,
    maxPrepTime,
    maxKcal,
    useStockOnly,
    stockIngredients: [],
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const criteria = parseCriteria(body);

    const ingredients = await db.ingredients.list();
    criteria.stockIngredients = ingredients.filter((i) => i.in_stock).map((i) => i.name);

    const recipe = await generateRecipe(criteria);
    return NextResponse.json({ recipe });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur inconnue";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
