"use server";

import { db } from "@/lib/repository";
import { revalidatePath } from "next/cache";
import type { CuisineType, MealType, RecipeIngredient } from "@/types";

export async function createRecipe(data: {
  title: string;
  image_url: string | null;
  meal_types: MealType[];
  cuisine: CuisineType | null;
  prep_time: number | null;
  kcal_per_serving: number | null;
  ingredients: RecipeIngredient[];
  steps: string[];
  tags: string[];
  notes: string | null;
  source?: string | null;
}) {
  const { source = "manual", ...rest } = data;
  const recipe = await db.recipes.create({ ...rest, source });
  revalidatePath("/recipes");
  return recipe;
}

export async function updateRecipe(
  id: string,
  data: {
    title: string;
    image_url: string | null;
    meal_types: MealType[];
    cuisine: CuisineType | null;
    prep_time: number | null;
    kcal_per_serving: number | null;
    ingredients: RecipeIngredient[];
    steps: string[];
    tags: string[];
    notes: string | null;
  }
) {
  await db.recipes.update(id, data);
  revalidatePath("/recipes");
  revalidatePath(`/recipes/${id}`);
}

export async function deleteRecipe(id: string) {
  await db.recipes.delete(id);
  revalidatePath("/recipes");
}
