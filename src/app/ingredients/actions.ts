"use server";

import { db } from "@/lib/repository";
import { revalidatePath } from "next/cache";

export async function createIngredient(formData: FormData) {
  await db.ingredients.create({
    name: (formData.get("name") as string).trim(),
  });
  revalidatePath("/ingredients");
}

export async function toggleIngredient(id: string, in_stock: boolean) {
  await db.ingredients.update(id, { in_stock });
  revalidatePath("/ingredients");
}

export async function updateIngredient(id: string, formData: FormData) {
  await db.ingredients.update(id, {
    name: (formData.get("name") as string).trim(),
  });
  revalidatePath("/ingredients");
}

export async function deleteIngredient(id: string) {
  await db.ingredients.delete(id);
  revalidatePath("/ingredients");
}
