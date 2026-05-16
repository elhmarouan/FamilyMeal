import { db } from "@/lib/repository";
import RecipeGenerator from "@/components/recipes/RecipeGenerator";
import type { CuisineType, MealType } from "@/types";
import { CUISINE_LABELS, MEAL_TYPE_LABELS } from "@/types";

export const dynamic = "force-dynamic";

type RawSearchParams = { [key: string]: string | string[] | undefined };

function firstString(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function parseInitialCriteria(params: RawSearchParams) {
  const mealTypeRaw = firstString(params.mealType);
  const cuisineRaw = firstString(params.cuisine);
  const tagsRaw = firstString(params.tags);
  const stockRaw = firstString(params.stock);

  const mealTypes: MealType[] =
    mealTypeRaw && mealTypeRaw in MEAL_TYPE_LABELS ? [mealTypeRaw as MealType] : [];

  const cuisine: CuisineType | null =
    cuisineRaw && cuisineRaw in CUISINE_LABELS ? (cuisineRaw as CuisineType) : null;

  const tags = tagsRaw
    ? Array.from(
        new Set(
          tagsRaw
            .split(",")
            .map((t) => t.trim())
            .filter((t) => t.length > 0)
        )
      )
    : [];

  const useStockOnly = stockRaw === "1";

  return { mealTypes, cuisine, tags, useStockOnly };
}

export default async function GenerateRecipePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const [params, ingredients, recipes] = await Promise.all([
    searchParams,
    db.ingredients.list(),
    db.recipes.list(),
  ]);
  const allTags = Array.from(new Set(recipes.flatMap((r) => r.tags))).sort();
  const initialCriteria = parseInitialCriteria(params);

  return (
    <main className="max-w-4xl mx-auto px-4 py-8 sm:py-10">
      <RecipeGenerator
        ingredients={ingredients}
        allTags={allTags}
        initialCriteria={initialCriteria}
      />
    </main>
  );
}
