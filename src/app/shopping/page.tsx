import { db } from "@/lib/repository";
import ShoppingList from "@/components/shopping/ShoppingList";

export const dynamic = "force-dynamic";

export default async function ShoppingPage() {
  const [items, ingredients] = await Promise.all([
    db.shoppingItems.list(),
    db.ingredients.list(),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Liste de courses</h1>
      <ShoppingList items={items} ingredients={ingredients} />
    </div>
  );
}
