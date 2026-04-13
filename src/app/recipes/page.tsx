import { db } from "@/lib/repository";
import RecipeList from "@/components/recipes/RecipeList";

export const dynamic = "force-dynamic";

export default async function RecipesPage() {
  const [recipes, ingredients] = await Promise.all([
    db.recipes.list(),
    db.ingredients.list(),
  ]);
  return (
    <div className="animate-fade-in">
      <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 mb-8">
        Recettes
      </h1>
      <RecipeList initialRecipes={recipes} ingredients={ingredients} />
    </div>
  );
}
