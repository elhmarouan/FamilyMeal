"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/repository";
import type { MealPlan, MealType } from "@/types";

export async function getMealPlansForWeek(
  start: string,
  end: string
): Promise<MealPlan[]> {
  return db.mealPlans.list(start, end);
}

export async function addMealPlan(
  date: string,
  meal_type: MealType,
  recipe_id: string
): Promise<MealPlan> {
  const plan = await db.mealPlans.create({ date, meal_type, recipe_id });
  revalidatePath("/meal-plan");
  return plan;
}

export async function removeMealPlan(id: string): Promise<void> {
  await db.mealPlans.delete(id);
  revalidatePath("/meal-plan");
}
