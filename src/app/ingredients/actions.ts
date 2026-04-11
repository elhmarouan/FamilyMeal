"use server";

import { db } from "@/lib/repository";
import type { IngredientCategory } from "@/types";
import { revalidatePath } from "next/cache";

export async function createIngredient(formData: FormData) {
  const category = (formData.get("category") as IngredientCategory | "") || null;
  await db.ingredients.create({
    name: (formData.get("name") as string).trim(),
    category,
  });
  revalidatePath("/ingredients");
}

export async function toggleIngredient(id: string, in_stock: boolean) {
  await db.ingredients.update(id, { in_stock });
  revalidatePath("/ingredients");
}

export async function updateIngredient(id: string, formData: FormData) {
  const category = (formData.get("category") as IngredientCategory | "") || null;
  await db.ingredients.update(id, {
    name: (formData.get("name") as string).trim(),
    category,
  });
  revalidatePath("/ingredients");
}

export async function deleteIngredient(id: string) {
  await db.ingredients.delete(id);
  revalidatePath("/ingredients");
}
