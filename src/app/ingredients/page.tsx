import IngredientList from "@/components/ingredients/IngredientList";
import { db } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function IngredientsPage() {
  const ingredients = await db.ingredients.list();

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Ingrédients</h1>
      <IngredientList ingredients={ingredients} />
    </div>
  );
}
