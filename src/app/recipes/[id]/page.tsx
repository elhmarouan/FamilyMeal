import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/repository";
import RecipeDetail from "@/components/recipes/RecipeDetail";

export const dynamic = "force-dynamic";

export default async function RecipeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [recipe, ingredients, allRecipes] = await Promise.all([
    db.recipes.get(id),
    db.ingredients.list(),
    db.recipes.list(),
  ]);
  if (!recipe) notFound();

  const allTags = Array.from(new Set(allRecipes.flatMap((r) => r.tags)));

  return (
    <div className="max-w-2xl mx-auto">
      <Link
        href="/recipes"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-brand-600 mb-5 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Retour aux recettes
      </Link>

      <RecipeDetail initialRecipe={recipe} ingredients={ingredients} allTags={allTags} />
    </div>
  );
}
