"use client";

import Image from "next/image";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { CuisineType, Ingredient, MealType, Recipe, RecipeIngredient, Unit } from "@/types";
import { CUISINE_LABELS, INGREDIENT_CATEGORIES, MEAL_TYPE_LABELS } from "@/types";
import { updateRecipe } from "@/app/recipes/actions";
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

const UNITS: Unit[] = ["g", "kg", "ml", "l", "tsp", "tbsp", "cup", "piece", "bunch"];

const UNIT_LABELS: Record<Unit, string> = {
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

const CARD_GRADIENTS = [
  "from-orange-100 to-amber-100",
  "from-green-100 to-emerald-100",
  "from-blue-100 to-sky-100",
  "from-purple-100 to-violet-100",
  "from-rose-100 to-pink-100",
];

function cardGradient(id: string) {
  return CARD_GRADIENTS[id.charCodeAt(id.length - 1) % CARD_GRADIENTS.length];
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface IngredientRow {
  name: string;
  quantity: string;
  unit: Unit;
}

interface FormState {
  title: string;
  image_url: string;
  meal_types: MealType[];
  cuisine: CuisineType | null;
  prep_time: string;
  kcal_per_serving: string;
  ingredients: IngredientRow[];
  steps: string[];
  tags: string[];
  notes: string;
}

function recipeToForm(recipe: Recipe): FormState {
  return {
    title: recipe.title,
    image_url: recipe.image_url ?? "",
    meal_types: [...recipe.meal_types],
    cuisine: recipe.cuisine,
    prep_time: recipe.prep_time != null ? String(recipe.prep_time) : "",
    kcal_per_serving: recipe.kcal_per_serving != null ? String(recipe.kcal_per_serving) : "",
    ingredients:
      recipe.ingredients.length > 0
        ? recipe.ingredients.map((i) => ({
            name: i.name,
            quantity: String(i.quantity),
            unit: i.unit,
          }))
        : [{ name: "", quantity: "", unit: "piece" }],
    steps: recipe.steps.length > 0 ? [...recipe.steps] : [""],
    tags: [...recipe.tags],
    notes: recipe.notes ?? "",
  };
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function RecipeDetail({
  initialRecipe,
  ingredients,
  allTags = [],
}: {
  initialRecipe: Recipe;
  ingredients: Ingredient[];
  allTags?: string[];
}) {
  const router = useRouter();
  const [recipe, setRecipe] = useState(initialRecipe);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<FormState>(() => recipeToForm(initialRecipe));
  const [isPending, startTransition] = useTransition();
  const [activeIngIdx, setActiveIngIdx] = useState<number | null>(null);

  // Sync when server re-fetches (after router.refresh)
  useEffect(() => {
    setRecipe(initialRecipe);
  }, [initialRecipe]);

  function getSuggestions(query: string): Ingredient[] {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return ingredients.filter((i) => i.name.toLowerCase().includes(q)).slice(0, 6);
  }

  // ─── Form helpers ──────────────────────────────────────────────────────────

  function toggleMealType(mt: MealType) {
    setForm((f) => ({
      ...f,
      meal_types: f.meal_types.includes(mt)
        ? f.meal_types.filter((m) => m !== mt)
        : [...f.meal_types, mt],
    }));
  }

  function updateIngredient(idx: number, field: keyof IngredientRow, value: string) {
    setForm((f) => ({
      ...f,
      ingredients: f.ingredients.map((ing, i) =>
        i === idx ? { ...ing, [field]: value } : ing
      ),
    }));
  }

  function updateStep(idx: number, value: string) {
    setForm((f) => ({
      ...f,
      steps: f.steps.map((s, i) => (i === idx ? value : s)),
    }));
  }

  function canSubmit() {
    return (
      form.title.trim().length > 0 &&
      form.meal_types.length > 0 &&
      form.ingredients.some((i) => i.name.trim()) &&
      form.steps.some((s) => s.trim())
    );
  }

  // ─── Actions ──────────────────────────────────────────────────────────────

  function handleSave() {
    if (!canSubmit()) return;

    const recipeIngredients: RecipeIngredient[] = form.ingredients
      .filter((i) => i.name.trim())
      .map((i) => ({
        name: i.name.trim(),
        quantity: parseFloat(i.quantity) || 0,
        unit: i.unit,
      }));
    const steps = form.steps.filter((s) => s.trim());

    const updatedRecipe: Recipe = {
      ...recipe,
      title: form.title.trim(),
      image_url: form.image_url.trim() || null,
      meal_types: form.meal_types,
      cuisine: form.cuisine,
      prep_time: form.prep_time ? parseInt(form.prep_time, 10) : null,
      kcal_per_serving: form.kcal_per_serving ? parseInt(form.kcal_per_serving, 10) : null,
      ingredients: recipeIngredients,
      steps,
      tags: form.tags,
      notes: form.notes.trim() || null,
    };

    // Optimistic update
    setRecipe(updatedRecipe);
    setEditing(false);

    startTransition(async () => {
      await updateRecipe(recipe.id, {
        title: updatedRecipe.title,
        image_url: updatedRecipe.image_url,
        meal_types: updatedRecipe.meal_types,
        cuisine: updatedRecipe.cuisine,
        prep_time: updatedRecipe.prep_time,
        kcal_per_serving: updatedRecipe.kcal_per_serving,
        ingredients: updatedRecipe.ingredients,
        steps: updatedRecipe.steps,
        tags: updatedRecipe.tags,
        notes: updatedRecipe.notes,
      });
      router.refresh();
    });
  }

  function handleCancel() {
    setForm(recipeToForm(recipe));
    setEditing(false);
    setActiveIngIdx(null);
  }

  // ─── Edit form ─────────────────────────────────────────────────────────────

  if (editing) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
        <h2 className="text-base font-semibold text-gray-800 mb-4">Modifier la recette</h2>

        <div className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Titre <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-400"
            />
          </div>

          {/* Meal types */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Catégories <span className="text-red-400">*</span>
              <span className="text-gray-400 font-normal ml-1">(plusieurs possibles)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_MEAL_TYPES.map((mt) => (
                <button
                  key={mt}
                  type="button"
                  onClick={() => toggleMealType(mt)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                    form.meal_types.includes(mt)
                      ? "bg-brand-500 text-white border-brand-500"
                      : "bg-white text-gray-600 border-gray-300 hover:border-brand-400"
                  }`}
                >
                  {MEAL_TYPE_EMOJIS[mt]} {MEAL_TYPE_LABELS[mt]}
                </button>
              ))}
            </div>
          </div>

          {/* Cuisine */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Spécialité</label>
            <select
              value={form.cuisine ?? ""}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  cuisine: (e.target.value as CuisineType) || null,
                }))
              }
              className="w-full sm:w-56 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-400 bg-white"
            >
              <option value="">— Aucune —</option>
              {(Object.keys(CUISINE_LABELS) as CuisineType[]).map((c) => (
                <option key={c} value={c}>
                  {CUISINE_LABELS[c]}
                </option>
              ))}
            </select>
          </div>

          {/* Image URL + prep time + kcal */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block text-xs font-medium text-gray-700 mb-1">Image URL</label>
              <input
                type="text"
                value={form.image_url}
                onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Préparation (min)
              </label>
              <input
                type="number"
                min="0"
                value={form.prep_time}
                onChange={(e) => setForm((f) => ({ ...f, prep_time: e.target.value }))}
                placeholder="30"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Kcal / portion</label>
              <input
                type="number"
                min="0"
                value={form.kcal_per_serving}
                onChange={(e) => setForm((f) => ({ ...f, kcal_per_serving: e.target.value }))}
                placeholder="450"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-400"
              />
            </div>
          </div>

          {/* Ingredients */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Ingrédients <span className="text-red-400">*</span>
            </label>
            <div className="space-y-2">
              {form.ingredients.map((ing, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      value={ing.name}
                      onChange={(e) => {
                        updateIngredient(idx, "name", e.target.value);
                        setActiveIngIdx(idx);
                      }}
                      onFocus={() => setActiveIngIdx(idx)}
                      onBlur={() => setTimeout(() => setActiveIngIdx(null), 150)}
                      placeholder="Nom de l'ingrédient"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-400"
                    />
                    {activeIngIdx === idx && getSuggestions(ing.name).length > 0 && (
                      <ul className="absolute z-20 left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden max-h-48 overflow-y-auto">
                        {getSuggestions(ing.name).map((s) => (
                          <li key={s.id}>
                            <button
                              type="button"
                              onMouseDown={() => {
                                updateIngredient(idx, "name", s.name);
                                setActiveIngIdx(null);
                              }}
                              className="w-full text-left px-3 py-2 text-sm hover:bg-brand-50 flex items-center justify-between gap-2"
                            >
                              <span>{s.name}</span>
                              {s.category && (
                                <span className="text-xs text-gray-400 shrink-0">
                                  {INGREDIENT_CATEGORIES[s.category]}
                                </span>
                              )}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={ing.quantity}
                    onChange={(e) => updateIngredient(idx, "quantity", e.target.value)}
                    placeholder="Qté"
                    className="w-20 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-400"
                  />
                  <select
                    value={ing.unit}
                    onChange={(e) => updateIngredient(idx, "unit", e.target.value)}
                    className="px-2 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-400 bg-white"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {UNIT_LABELS[u]}
                      </option>
                    ))}
                  </select>
                  {form.ingredients.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          ingredients: f.ingredients.filter((_, i) => i !== idx),
                        }))
                      }
                      className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  ingredients: [...f.ingredients, { name: "", quantity: "", unit: "piece" }],
                }))
              }
              className="mt-2 flex items-center gap-1 text-xs text-gray-400 hover:text-brand-600 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Ajouter un ingrédient
            </button>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Tags</label>
            <TagInput
              value={form.tags}
              onChange={(tags) => setForm((f) => ({ ...f, tags }))}
              allTags={allTags}
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Description, lien YouTube, Instagram…"
              rows={3}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-400 resize-none"
            />
          </div>

          {/* Steps */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Étapes <span className="text-red-400">*</span>
            </label>
            <div className="space-y-2">
              {form.steps.map((step, idx) => (
                <div key={idx} className="flex gap-2 items-start">
                  <span className="mt-2.5 flex-shrink-0 w-5 h-5 rounded-full bg-brand-100 text-brand-600 text-xs font-semibold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <textarea
                    value={step}
                    onChange={(e) => updateStep(idx, e.target.value)}
                    placeholder={`Étape ${idx + 1}`}
                    rows={2}
                    className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-400 resize-none"
                  />
                  {form.steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          steps: f.steps.filter((_, i) => i !== idx),
                        }))
                      }
                      className="mt-2 p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, steps: [...f.steps, ""] }))}
              className="mt-2 flex items-center gap-1 text-xs text-gray-400 hover:text-brand-600 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Ajouter une étape
            </button>
          </div>
        </div>

        {/* Form actions */}
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isPending || !canSubmit()}
            className="px-4 py-2 text-sm font-medium text-white bg-brand-500 rounded-lg hover:bg-brand-600 disabled:opacity-40 transition-colors"
          >
            {isPending ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </div>
    );
  }

  // ─── View ──────────────────────────────────────────────────────────────────

  return (
    <div>
      {/* Image / placeholder */}
      <div className="relative aspect-video rounded-xl overflow-hidden mb-6">
        {recipe.image_url ? (
          <Image
            src={recipe.image_url}
            alt={recipe.title}
            fill
            unoptimized
            className="object-cover"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${cardGradient(recipe.id)} flex items-center justify-center`}
          >
            <span className="text-6xl">🍽️</span>
          </div>
        )}
      </div>

      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between gap-3 mb-3">
          <h1 className="text-2xl font-bold text-gray-900">{recipe.title}</h1>
          <button
            onClick={() => {
              setForm(recipeToForm(recipe));
              setEditing(true);
            }}
            className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
            Éditer
          </button>
        </div>

        {/* Meal type badges + cuisine */}
        {(recipe.meal_types.length > 0 || recipe.cuisine) && (
          <div className="flex flex-wrap gap-2 mb-4">
            {recipe.meal_types.map((mt) => (
              <span
                key={mt}
                className="px-3 py-1 bg-brand-50 text-brand-700 text-sm font-medium rounded-full"
              >
                {MEAL_TYPE_EMOJIS[mt]} {MEAL_TYPE_LABELS[mt]}
              </span>
            ))}
            {recipe.cuisine && (
              <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm font-medium rounded-full">
                {CUISINE_LABELS[recipe.cuisine]}
              </span>
            )}
          </div>
        )}

        {/* Tags */}
        {recipe.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {recipe.tags.map((tag) => (
              <span key={tag} className="px-2.5 py-1 bg-gray-100 text-gray-600 text-sm rounded-full">
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Stats row */}
        {(recipe.prep_time != null || recipe.kcal_per_serving != null) && (
          <div className="flex gap-4 text-sm text-gray-600">
            {recipe.prep_time != null && (
              <div className="flex items-center gap-1.5">
                <svg
                  className="w-4 h-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span>{recipe.prep_time} min</span>
              </div>
            )}
            {recipe.kcal_per_serving != null && (
              <div className="flex items-center gap-1">
                <span>🔥</span>
                <span>{recipe.kcal_per_serving} kcal / portion</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Notes */}
      {recipe.notes && (
        <section className="mb-8">
          <h2 className="text-lg font-semibold text-gray-800 mb-3">Notes</h2>
          <div className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm text-gray-700 whitespace-pre-wrap break-words leading-relaxed">
            {recipe.notes.split(/(https?:\/\/[^\s]+)/g).map((part, i) =>
              /^https?:\/\//.test(part) ? (
                <a
                  key={i}
                  href={part}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-600 underline break-all"
                >
                  {part}
                </a>
              ) : (
                part
              )
            )}
          </div>
        </section>
      )}

      {/* Ingredients */}
      {(() => {
        const stockIndex = new Map(
          ingredients.map((i) => [i.name.toLowerCase(), i.in_stock])
        );
        return (
          <section className="mb-8">
            <h2 className="text-lg font-semibold text-gray-800 mb-3">
              Ingrédients
              <span className="ml-2 text-sm font-normal text-gray-400">
                ({recipe.ingredients.length})
              </span>
            </h2>
            <ul className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
              {recipe.ingredients.map((ing, i) => {
                const inStock = stockIndex.get(ing.name.toLowerCase());
                return (
                  <li key={i} className="flex items-center gap-3 px-4 py-3 bg-white">
                    <span className="flex-1 text-gray-800">{ing.name}</span>
                    <span className="text-sm text-gray-500 shrink-0">
                      {ing.quantity} {UNIT_LABELS[ing.unit]}
                    </span>
                    {inStock === true && (
                      <span className="shrink-0 text-xs font-medium px-2 py-0.5 rounded-full bg-green-50 text-green-700">
                        En stock
                      </span>
                    )}
                    {inStock === false && (
                      <span className="shrink-0 text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-600">
                        Épuisé
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })()}

      {/* Steps */}
      <section>
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Préparation</h2>
        <ol className="space-y-4">
          {recipe.steps.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex-shrink-0 w-7 h-7 rounded-full bg-brand-100 text-brand-600 text-sm font-semibold flex items-center justify-center">
                {i + 1}
              </span>
              <p className="text-gray-700 leading-relaxed pt-0.5">{step}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
