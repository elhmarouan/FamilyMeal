import { db } from "@/lib/repository";
import ShoppingList from "@/components/shopping/ShoppingList";

export const dynamic = "force-dynamic";

export default async function ShoppingPage() {
  const [items, ingredients] = await Promise.all([
    db.shoppingItems.list(),
    db.ingredients.list(),
  ]);

  return (
    <div className="animate-fade-in">
      <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 mb-8">
        Liste de courses
      </h1>
      <ShoppingList items={items} ingredients={ingredients} />
    </div>
  );
}
