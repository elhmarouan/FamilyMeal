"use client";

import Image from "next/image";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { CuisineType, Ingredient, MealType, Recipe, RecipeIngredient, Unit } from "@/types";
import { CUISINE_LABELS, INGREDIENT_CATEGORIES, MEAL_TYPE_LABELS } from "@/types";
import { updateRecipe } from "@/app/recipes/actions";
import { TagInput } from "./TagInput";
import {
  Pencil,
  Clock,
  Flame,
  Plus,
  X,
} from "lucide-react";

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
  "from-orange-200 to-amber-100",
  "from-green-200 to-emerald-100",
  "from-blue-200 to-sky-100",
  "from-purple-200 to-violet-100",
  "from-rose-200 to-pink-100",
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
      <div className="card p-6 animate-scale-in">
        <h2 className="text-lg font-bold text-gray-900 mb-5">Modifier la recette</h2>

        <div className="space-y-5">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">
              Titre <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="input"
            />
          </div>

          {/* Meal types */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">
              Catégories <span className="text-red-400">*</span>
              <span className="text-gray-400 font-normal ml-1">(plusieurs possibles)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_MEAL_TYPES.map((mt) => (
                <button
                  key={mt}
                  type="button"
                  onClick={() => toggleMealType(mt)}
                  className={`pill border ${
                    form.meal_types.includes(mt)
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
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Spécialité</label>
            <select
              value={form.cuisine ?? ""}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  cuisine: (e.target.value as CuisineType) || null,
                }))
              }
              className="input !w-full sm:!w-56"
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
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Image URL</label>
              <input
                type="text"
                value={form.image_url}
                onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
                placeholder="https://..."
                className="input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Préparation (min)
              </label>
              <input
                type="number"
                min="0"
                value={form.prep_time}
                onChange={(e) => setForm((f) => ({ ...f, prep_time: e.target.value }))}
                placeholder="30"
                className="input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Kcal / portion</label>
              <input
                type="number"
                min="0"
                value={form.kcal_per_serving}
                onChange={(e) => setForm((f) => ({ ...f, kcal_per_serving: e.target.value }))}
                placeholder="450"
                className="input"
              />
            </div>
          </div>

          {/* Ingredients */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">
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
                      className="input"
                    />
                    {activeIngIdx === idx && getSuggestions(ing.name).length > 0 && (
                      <ul className="absolute z-20 left-0 right-0 top-full mt-1 bg-white/95 backdrop-blur-lg border border-gray-200/80 rounded-xl shadow-elevated overflow-hidden max-h-48 overflow-y-auto">
                        {getSuggestions(ing.name).map((s) => (
                          <li key={s.id}>
                            <button
                              type="button"
                              onMouseDown={() => {
                                updateIngredient(idx, "name", s.name);
                                setActiveIngIdx(null);
                              }}
                              className="w-full text-left px-3.5 py-2.5 text-sm hover:bg-brand-50 flex items-center justify-between gap-2 transition-colors"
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
                    className="input !w-20"
                  />
                  <select
                    value={ing.unit}
                    onChange={(e) => updateIngredient(idx, "unit", e.target.value)}
                    className="input !w-auto"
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
                      className="p-2 text-gray-400 hover:text-red-500 rounded-lg transition-colors"
                    >
                      <X className="w-4 h-4" />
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
              className="mt-2.5 flex items-center gap-1.5 text-xs text-gray-400 hover:text-brand-600 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Ajouter un ingrédient
            </button>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Tags</label>
            <TagInput
              value={form.tags}
              onChange={(tags) => setForm((f) => ({ ...f, tags }))}
              allTags={allTags}
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Description, lien YouTube, Instagram..."
              rows={3}
              className="input resize-none"
            />
          </div>

          {/* Steps */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">
              Étapes <span className="text-red-400">*</span>
            </label>
            <div className="space-y-2">
              {form.steps.map((step, idx) => (
                <div key={idx} className="flex gap-2 items-start">
                  <span className="mt-2.5 flex-shrink-0 w-6 h-6 rounded-full bg-gradient-to-br from-brand-400 to-brand-500 text-white text-xs font-bold flex items-center justify-center shadow-sm">
                    {idx + 1}
                  </span>
                  <textarea
                    value={step}
                    onChange={(e) => updateStep(idx, e.target.value)}
                    placeholder={`Étape ${idx + 1}`}
                    rows={2}
                    className="input flex-1 resize-none"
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
                      className="mt-2 p-2 text-gray-400 hover:text-red-500 rounded-lg transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, steps: [...f.steps, ""] }))}
              className="mt-2.5 flex items-center gap-1.5 text-xs text-gray-400 hover:text-brand-600 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Ajouter une étape
            </button>
          </div>
        </div>

        {/* Form actions */}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="btn-ghost"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isPending || !canSubmit()}
            className="btn-primary"
          >
            {isPending ? "Enregistrement..." : "Enregistrer"}
          </button>
        </div>
      </div>
    );
  }

  // ─── View ──────────────────────────────────────────────────────────────────

  return (
    <div>
      {/* Image / placeholder */}
      <div className="relative aspect-video rounded-2xl overflow-hidden mb-8 shadow-card">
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
            <span className="text-6xl opacity-60">🍽️</span>
          </div>
        )}
      </div>

      {/* Header */}
      <div className="mb-8">
        <div className="flex items-start justify-between gap-3 mb-4">
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">{recipe.title}</h1>
          <button
            onClick={() => {
              setForm(recipeToForm(recipe));
              setEditing(true);
            }}
            className="btn-ghost flex-shrink-0 !bg-white/60"
          >
            <Pencil className="w-4 h-4" />
            Éditer
          </button>
        </div>

        {/* Meal type badges + cuisine */}
        {(recipe.meal_types.length > 0 || recipe.cuisine) && (
          <div className="flex flex-wrap gap-2 mb-4">
            {recipe.meal_types.map((mt) => (
              <span
                key={mt}
                className="px-3 py-1 bg-brand-50/80 text-brand-700 text-sm font-semibold rounded-full"
              >
                {MEAL_TYPE_EMOJIS[mt]} {MEAL_TYPE_LABELS[mt]}
              </span>
            ))}
            {recipe.cuisine && (
              <span className="px-3 py-1 bg-gray-100/80 text-gray-700 text-sm font-semibold rounded-full">
                {CUISINE_LABELS[recipe.cuisine]}
              </span>
            )}
          </div>
        )}

        {/* Tags */}
        {recipe.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {recipe.tags.map((tag) => (
              <span key={tag} className="px-2.5 py-1 bg-gray-100/80 text-gray-600 text-sm rounded-full">
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Stats row */}
        {(recipe.prep_time != null || recipe.kcal_per_serving != null) && (
          <div className="flex gap-5 text-sm text-gray-600">
            {recipe.prep_time != null && (
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-400" />
                <span>{recipe.prep_time} min</span>
              </div>
            )}
            {recipe.kcal_per_serving != null && (
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-gray-400" />
                <span>{recipe.kcal_per_serving} kcal / portion</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Notes */}
      {recipe.notes && (
        <section className="mb-8">
          <h2 className="text-lg font-bold text-gray-900 mb-3">Notes</h2>
          <div className="card !bg-surface-100/60 px-5 py-4 text-sm text-gray-700 whitespace-pre-wrap break-words leading-relaxed">
            {recipe.notes.split(/(https?:\/\/[^\s]+)/g).map((part, i) =>
              /^https?:\/\//.test(part) ? (
                <a
                  key={i}
                  href={part}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-600 underline break-all hover:text-brand-800 transition-colors"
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
            <h2 className="text-lg font-bold text-gray-900 mb-3">
              Ingrédients
              <span className="ml-2 text-sm font-normal text-gray-400">
                ({recipe.ingredients.length})
              </span>
            </h2>
            <ul className="card divide-y divide-gray-100/60 overflow-hidden">
              {recipe.ingredients.map((ing, i) => {
                const inStock = stockIndex.get(ing.name.toLowerCase());
                return (
                  <li key={i} className="flex items-center gap-3 px-5 py-3.5">
                    <span className="flex-1 text-gray-800 font-medium">{ing.name}</span>
                    <span className="text-sm text-gray-500 shrink-0">
                      {ing.quantity} {UNIT_LABELS[ing.unit]}
                    </span>
                    {inStock === true && (
                      <span className="shrink-0 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-green-50 text-green-700">
                        En stock
                      </span>
                    )}
                    {inStock === false && (
                      <span className="shrink-0 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-red-50 text-red-600">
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
        <h2 className="text-lg font-bold text-gray-900 mb-5">Préparation</h2>
        <ol className="space-y-5">
          {recipe.steps.map((step, i) => (
            <li key={i} className="flex gap-4">
              <span className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-brand-400 to-brand-500 text-white text-sm font-bold flex items-center justify-center shadow-sm">
                {i + 1}
              </span>
              <p className="text-gray-700 leading-relaxed pt-1">{step}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
