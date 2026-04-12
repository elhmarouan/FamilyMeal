"use server";

import { db } from "@/lib/repository";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { IngredientCategory } from "@/types";

export async function generateShoppingList() {
  const [ingredients, existing] = await Promise.all([
    db.ingredients.list(),
    db.shoppingItems.list(),
  ]);

  const existingIngredientIds = new Set(
    existing.map((i) => i.ingredient_id).filter(Boolean)
  );

  const toAdd = ingredients.filter(
    (i) => !i.in_stock && !existingIngredientIds.has(i.id)
  );

  await Promise.all(
    toAdd.map((i) =>
      db.shoppingItems.create({
        ingredient_id: i.id,
        name: i.name,
        category: i.category,
      })
    )
  );

  redirect("/shopping");
}

export async function addShoppingItem(data: {
  name: string;
  category: IngredientCategory | null;
}) {
  await db.shoppingItems.create({
    name: data.name,
    category: data.category,
    ingredient_id: null,
  });
  revalidatePath("/shopping");
}

export async function toggleShoppingItem(id: string, checked: boolean) {
  await db.shoppingItems.update(id, { checked });
  revalidatePath("/shopping");
}

export async function deleteShoppingItem(id: string) {
  await db.shoppingItems.delete(id);
  revalidatePath("/shopping");
}

export async function clearShoppingList() {
  const items = await db.shoppingItems.list();
  await Promise.all(items.map((i) => db.shoppingItems.delete(i.id)));
  revalidatePath("/shopping");
}

export async function syncCheckedToStock() {
  const items = await db.shoppingItems.list();
  const toSync = items.filter((i) => i.checked && i.ingredient_id);

  await Promise.all(
    toSync.map(async (item) => {
      await db.ingredients.update(item.ingredient_id!, { in_stock: true });
      await db.shoppingItems.delete(item.id);
    })
  );

  revalidatePath("/shopping");
  revalidatePath("/ingredients");
}
