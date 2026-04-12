"use server";

import { db } from "@/lib/repository";
import { revalidatePath } from "next/cache";
import type { MealType, RecipeIngredient } from "@/types";

export async function createRecipe(data: {
  title: string;
  image_url: string | null;
  meal_types: MealType[];
  prep_time: number | null;
  kcal_per_serving: number | null;
  ingredients: RecipeIngredient[];
  steps: string[];
}) {
  await db.recipes.create({ ...data, source: "manual" });
  revalidatePath("/recipes");
}

export async function deleteRecipe(id: string) {
  await db.recipes.delete(id);
  revalidatePath("/recipes");
}
