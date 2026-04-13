import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/repository";
import RecipeDetail from "@/components/recipes/RecipeDetail";
import { ArrowLeft } from "lucide-react";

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
    <div className="max-w-2xl mx-auto animate-fade-in">
      <Link
        href="/recipes"
        className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-brand-600 mb-6 transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
        Retour aux recettes
      </Link>

      <RecipeDetail initialRecipe={recipe} ingredients={ingredients} allTags={allTags} />
    </div>
  );
}
