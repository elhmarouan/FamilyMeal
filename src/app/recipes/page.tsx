import { db } from "@/lib/repository";
import RecipeList from "@/components/recipes/RecipeList";

export const dynamic = "force-dynamic";

export default async function RecipesPage() {
  const [recipes, ingredients] = await Promise.all([
    db.recipes.list(),
    db.ingredients.list(),
  ]);
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Recettes</h1>
      <RecipeList initialRecipes={recipes} ingredients={ingredients} />
    </div>
  );
}
