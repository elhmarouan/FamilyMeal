import IngredientList from "@/components/ingredients/IngredientList";
import { db } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function IngredientsPage() {
  const ingredients = await db.ingredients.list();

  return (
    <div className="animate-fade-in">
      <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 mb-8">
        Ingrédients
      </h1>
      <IngredientList ingredients={ingredients} />
    </div>
  );
}
