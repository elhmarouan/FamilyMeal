import { db } from "@/lib/repository";
import RecipeGenerator from "@/components/recipes/RecipeGenerator";

export const dynamic = "force-dynamic";

export default async function GenerateRecipePage() {
  const [ingredients, recipes] = await Promise.all([
    db.ingredients.list(),
    db.recipes.list(),
  ]);
  const allTags = Array.from(new Set(recipes.flatMap((r) => r.tags))).sort();

  return (
    <main className="max-w-4xl mx-auto px-4 py-8 sm:py-10">
      <RecipeGenerator ingredients={ingredients} allTags={allTags} />
    </main>
  );
}
