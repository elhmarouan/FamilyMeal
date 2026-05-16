"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  ArrowLeft,
  Check,
  Clock,
  Flame,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import { createRecipe } from "@/app/recipes/actions";
import type { CuisineType, Ingredient, MealType, Recipe } from "@/types";
import { CUISINE_LABELS, MEAL_TYPE_LABELS } from "@/types";
import { TagInput } from "./TagInput";

// ─── Constants ────────────────────────────────────────────────────────────────

const MEAL_TYPE_EMOJIS: Record<MealType, string> = {
  breakfast: "☀️",
  lunch: "🍽️",
  dinner: "🌙",
  snack: "🍎",
  dessert: "🍰",
};

const ALL_MEAL_TYPES: MealType[] = ["breakfast", "lunch", "dinner", "snack", "dessert"];

const UNIT_LABELS: Record<string, string> = {
  g: "g",
  kg: "kg",
  ml: "ml",
  l: "l",
  tsp: "c. à café",
  tbsp: "c. à soupe",
  cup: "tasse",
  piece: "pièce",
  bunch: "bouquet",
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface CriteriaState {
  cuisine: CuisineType | null;
  mealTypes: MealType[];
  tags: string[];
  freeformPrompt: string;
  maxPrepTime: string;
  maxKcal: string;
  useStockOnly: boolean;
}

type GeneratedRecipe = Omit<Recipe, "id" | "created_at">;

const EMPTY_CRITERIA: CriteriaState = {
  cuisine: null,
  mealTypes: [],
  tags: [],
  freeformPrompt: "",
  maxPrepTime: "",
  maxKcal: "",
  useStockOnly: false,
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function RecipeGenerator({
  ingredients,
  allTags,
  initialCriteria,
}: {
  ingredients: Ingredient[];
  allTags: string[];
  initialCriteria?: Partial<CriteriaState>;
}) {
  const router = useRouter();
  const [criteria, setCriteria] = useState<CriteriaState>({
    ...EMPTY_CRITERIA,
    ...initialCriteria,
  });
  const [generated, setGenerated] = useState<GeneratedRecipe | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savePending, startSaveTransition] = useTransition();

  const stockCount = ingredients.filter((i) => i.in_stock).length;

  function toggleMealType(mt: MealType) {
    setCriteria((c) => ({
      ...c,
      mealTypes: c.mealTypes.includes(mt)
        ? c.mealTypes.filter((m) => m !== mt)
        : [...c.mealTypes, mt],
    }));
  }

  async function handleGenerate() {
    setError(null);
    setGenerating(true);
    try {
      const res = await fetch("/api/generate-recipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cuisine: criteria.cuisine,
          mealTypes: criteria.mealTypes,
          tags: criteria.tags,
          freeformPrompt: criteria.freeformPrompt,
          maxPrepTime: criteria.maxPrepTime ? parseInt(criteria.maxPrepTime, 10) : null,
          maxKcal: criteria.maxKcal ? parseInt(criteria.maxKcal, 10) : null,
          useStockOnly: criteria.useStockOnly,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Erreur ${res.status}`);
      }
      const data = await res.json();
      setGenerated(data.recipe);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setGenerating(false);
    }
  }

  function handleSave() {
    if (!generated) return;
    startSaveTransition(async () => {
      const saved = await createRecipe({
        title: generated.title,
        image_url: generated.image_url,
        meal_types: generated.meal_types,
        cuisine: generated.cuisine,
        prep_time: generated.prep_time,
        kcal_per_serving: generated.kcal_per_serving,
        ingredients: generated.ingredients,
        steps: generated.steps,
        tags: generated.tags,
        notes: generated.notes,
        source: "AI",
      });
      router.push(`/recipes/${saved.id}`);
    });
  }

  function handleReset() {
    setGenerated(null);
    setError(null);
  }

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <Link
          href="/recipes"
          className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-white/60 transition-colors"
          aria-label="Retour aux recettes"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-brand-500" />
            Générer une recette avec l&apos;IA
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Choisis tes critères, l&apos;IA te propose une recette complète à sauvegarder.
          </p>
        </div>
      </div>

      {!generated && (
        <div className="card p-6 sm:p-7 space-y-6">
          {/* Meal types */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2">
              Type(s) de repas
              <span className="text-gray-400 font-normal ml-1">(plusieurs possibles)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_MEAL_TYPES.map((mt) => (
                <button
                  key={mt}
                  type="button"
                  onClick={() => toggleMealType(mt)}
                  className={`pill border ${
                    criteria.mealTypes.includes(mt)
                      ? "pill-active border-transparent"
                      : "pill-inactive"
                  }`}
                >
                  {MEAL_TYPE_EMOJIS[mt]} {MEAL_TYPE_LABELS[mt]}
                </button>
              ))}
            </div>
          </div>

          {/* Cuisine */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2">
              Spécialité culinaire
            </label>
            <select
              value={criteria.cuisine ?? ""}
              onChange={(e) =>
                setCriteria((c) => ({
                  ...c,
                  cuisine: (e.target.value as CuisineType) || null,
                }))
              }
              className="input !w-full sm:!w-72"
            >
              <option value="">— Au choix de l&apos;IA —</option>
              {(Object.keys(CUISINE_LABELS) as CuisineType[]).map((c) => (
                <option key={c} value={c}>
                  {CUISINE_LABELS[c]}
                </option>
              ))}
            </select>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2">
              Tags / contraintes
              <span className="text-gray-400 font-normal ml-1">
                (ex : végétarien, rapide, sans gluten…)
              </span>
            </label>
            <TagInput
              value={criteria.tags}
              onChange={(tags) => setCriteria((c) => ({ ...c, tags }))}
              allTags={allTags}
            />
          </div>

          {/* Prep time + kcal */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2">
                Temps max (min)
              </label>
              <input
                type="number"
                min="0"
                value={criteria.maxPrepTime}
                onChange={(e) => setCriteria((c) => ({ ...c, maxPrepTime: e.target.value }))}
                placeholder="ex : 30"
                className="input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2">
                Kcal max / portion
              </label>
              <input
                type="number"
                min="0"
                value={criteria.maxKcal}
                onChange={(e) => setCriteria((c) => ({ ...c, maxKcal: e.target.value }))}
                placeholder="ex : 500"
                className="input"
              />
            </div>
          </div>

          {/* Stock only */}
          <div>
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={criteria.useStockOnly}
                onChange={(e) =>
                  setCriteria((c) => ({ ...c, useStockOnly: e.target.checked }))
                }
                className="mt-0.5 w-4 h-4 rounded text-brand-500 focus:ring-brand-400"
              />
              <span className="text-sm">
                <span className="font-semibold text-gray-700 group-hover:text-gray-900">
                  Utiliser uniquement les ingrédients en stock
                </span>
                <span className="block text-xs text-gray-500 mt-0.5">
                  {stockCount > 0
                    ? `${stockCount} ingrédient${stockCount > 1 ? "s" : ""} en stock dans le garde-manger`
                    : "Aucun ingrédient en stock — l'IA proposera des ingrédients libres."}
                </span>
              </span>
            </label>
          </div>

          {/* Freeform prompt */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2">
              Consigne supplémentaire
              <span className="text-gray-400 font-normal ml-1">(optionnel)</span>
            </label>
            <textarea
              value={criteria.freeformPrompt}
              onChange={(e) =>
                setCriteria((c) => ({ ...c, freeformPrompt: e.target.value }))
              }
              placeholder="Ex : pour 6 personnes, avec du poulet, plat festif, recette de ma grand-mère…"
              rows={3}
              className="input resize-none"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Action */}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="btn-primary"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Génération en cours…
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Générer la recette
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Preview of the generated recipe */}
      {generated && (
        <GeneratedPreview
          recipe={generated}
          ingredients={ingredients}
          onSave={handleSave}
          onRegenerate={handleGenerate}
          onReset={handleReset}
          isRegenerating={generating}
          isSaving={savePending}
          error={error}
        />
      )}
    </div>
  );
}

// ─── Preview sub-component ────────────────────────────────────────────────────

function GeneratedPreview({
  recipe,
  ingredients,
  onSave,
  onRegenerate,
  onReset,
  isRegenerating,
  isSaving,
  error,
}: {
  recipe: GeneratedRecipe;
  ingredients: Ingredient[];
  onSave: () => void;
  onRegenerate: () => void;
  onReset: () => void;
  isRegenerating: boolean;
  isSaving: boolean;
  error: string | null;
}) {
  const stockIndex = new Map(
    ingredients.map((i) => [i.name.toLowerCase(), i.in_stock])
  );

  return (
    <div className="space-y-5 animate-scale-in">
      <div className="card p-6 sm:p-8">
        {/* Title + badges */}
        <div className="flex items-start gap-2 mb-3">
          <Sparkles className="w-5 h-5 text-brand-500 flex-shrink-0 mt-1" />
          <h2 className="text-2xl font-bold text-gray-900 leading-tight">
            {recipe.title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-5">
          {recipe.meal_types.map((mt) => (
            <span
              key={mt}
              className="px-2.5 py-1 bg-brand-50 text-brand-700 text-xs font-semibold rounded-full"
            >
              {MEAL_TYPE_EMOJIS[mt]} {MEAL_TYPE_LABELS[mt]}
            </span>
          ))}
          {recipe.cuisine && (
            <span className="px-2.5 py-1 bg-gray-100 text-gray-700 text-xs font-semibold rounded-full">
              {CUISINE_LABELS[recipe.cuisine]}
            </span>
          )}
          {recipe.tags.map((tag) => (
            <span
              key={tag}
              className="px-2.5 py-1 bg-gray-100/70 text-gray-500 text-xs rounded-full"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-6">
          {recipe.prep_time != null && (
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-gray-400" />
              {recipe.prep_time} min
            </span>
          )}
          {recipe.kcal_per_serving != null && (
            <span className="flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-gray-400" />
              {recipe.kcal_per_serving} kcal / portion
            </span>
          )}
          <span className="text-gray-400">
            {recipe.ingredients.length} ingrédient{recipe.ingredients.length > 1 ? "s" : ""}
          </span>
        </div>

        {/* Ingredients */}
        <section className="mb-6">
          <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-3">
            Ingrédients
          </h3>
          <ul className="space-y-2">
            {recipe.ingredients.map((ing, i) => {
              const inStock = stockIndex.get(ing.name.toLowerCase());
              return (
                <li
                  key={i}
                  className="flex items-center justify-between gap-3 py-2 border-b border-gray-100 last:border-0"
                >
                  <span className="text-gray-800">
                    <span className="font-medium">
                      {ing.quantity > 0 ? `${ing.quantity} ` : ""}
                      {UNIT_LABELS[ing.unit] ?? ing.unit}
                    </span>{" "}
                    {ing.name}
                  </span>
                  {inStock === true && (
                    <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                      <Check className="w-3.5 h-3.5" />
                      En stock
                    </span>
                  )}
                  {inStock === false && (
                    <span className="text-xs text-red-500 font-medium">Épuisé</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* Steps */}
        <section>
          <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-3">
            Préparation
          </h3>
          <ol className="space-y-3">
            {recipe.steps.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex-shrink-0 w-7 h-7 rounded-full bg-gradient-to-br from-brand-400 to-brand-500 text-white text-xs font-bold flex items-center justify-center shadow-sm">
                  {i + 1}
                </span>
                <p className="text-gray-700 leading-relaxed pt-0.5">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        {recipe.notes && (
          <section className="mt-6 p-4 bg-gray-50/70 rounded-xl">
            <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">
              Notes
            </h3>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{recipe.notes}</p>
          </section>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-3 justify-end">
        <button
          type="button"
          onClick={onReset}
          disabled={isRegenerating || isSaving}
          className="btn-ghost"
        >
          <X className="w-4 h-4" />
          Modifier les critères
        </button>
        <button
          type="button"
          onClick={onRegenerate}
          disabled={isRegenerating || isSaving}
          className="btn-ghost"
        >
          {isRegenerating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          Régénérer
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={isRegenerating || isSaving}
          className="btn-primary"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Enregistrement…
            </>
          ) : (
            <>
              <Check className="w-4 h-4" />
              Sauvegarder cette recette
            </>
          )}
        </button>
      </div>
    </div>
  );
}
