"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { CuisineType, Ingredient, MealType, Recipe, RecipeIngredient, Unit } from "@/types";
import { CUISINE_LABELS, INGREDIENT_CATEGORIES, MEAL_TYPE_LABELS } from "@/types";
import { createRecipe, deleteRecipe } from "@/app/recipes/actions";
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

const EMPTY_FORM: FormState = {
  title: "",
  image_url: "",
  meal_types: [],
  cuisine: null,
  prep_time: "",
  kcal_per_serving: "",
  ingredients: [{ name: "", quantity: "", unit: "piece" }],
  steps: [""],
  tags: [],
  notes: "",
};

// ─── Sub-components (module-level to avoid remounting) ────────────────────────

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
        active
          ? "bg-brand-500 text-white"
          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
      }`}
    >
      {children}
    </button>
  );
}

function RecipeCard({
  recipe,
  isPending,
  onDelete,
  stockIndex,
}: {
  recipe: Recipe;
  isPending: boolean;
  onDelete: (id: string) => void;
  stockIndex: Map<string, boolean>;
}) {
  const tracked = recipe.ingredients.filter(
    (ing) => stockIndex.has(ing.name.toLowerCase())
  );
  const outOfStock = tracked.filter(
    (ing) => stockIndex.get(ing.name.toLowerCase()) === false
  ).length;
  const allReady = tracked.length > 0 && outOfStock === 0;
  return (
    <Link
      href={`/recipes/${recipe.id}`}
      className="block bg-white border border-gray-200 rounded-xl overflow-hidden hover:border-brand-300 hover:shadow-sm transition-[border-color,box-shadow] group"
    >
      {/* Image / placeholder */}
      <div className="relative aspect-video">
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
            <span className="text-4xl">🍽️</span>
          </div>
        )}
        {/* Delete — visible on hover */}
        <button
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete(recipe.id); }}
          disabled={isPending}
          title="Supprimer"
          className="absolute top-2 right-2 p-1.5 bg-white/80 backdrop-blur-sm rounded-lg text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all disabled:opacity-40"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-800 leading-tight mb-2">{recipe.title}</h3>

        {(recipe.meal_types.length > 0 || recipe.cuisine) && (
          <div className="flex flex-wrap gap-1 mb-3">
            {recipe.meal_types.map((mt) => (
              <span
                key={mt}
                className="px-2 py-0.5 bg-brand-50 text-brand-700 text-xs font-medium rounded-full"
              >
                {MEAL_TYPE_EMOJIS[mt]} {MEAL_TYPE_LABELS[mt]}
              </span>
            ))}
            {recipe.cuisine && (
              <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs font-medium rounded-full">
                {CUISINE_LABELS[recipe.cuisine]}
              </span>
            )}
          </div>
        )}

        {recipe.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {recipe.tags.map((tag) => (
              <span key={tag} className="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs rounded-full">
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-3 text-xs text-gray-500">
          {recipe.prep_time != null && (
            <span className="flex items-center gap-1">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              {recipe.prep_time} min
            </span>
          )}
          {recipe.kcal_per_serving != null && (
            <span>🔥 {recipe.kcal_per_serving} kcal</span>
          )}
          <span className="ml-auto text-gray-400">{recipe.ingredients.length} ingr.</span>
          {outOfStock > 0 && (
            <span className="font-medium text-red-500">
              {outOfStock} manquant{outOfStock > 1 ? "s" : ""}
            </span>
          )}
          {allReady && (
            <span className="font-medium text-green-600">Prêt ✓</span>
          )}
        </div>
      </div>
    </Link>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function RecipeList({
  initialRecipes,
  ingredients,
}: {
  initialRecipes: Recipe[];
  ingredients: Ingredient[];
}) {
  const router = useRouter();
  const [recipes, setRecipes] = useState(initialRecipes);
  const [filter, setFilter] = useState<MealType | "all">("all");
  const [cuisineFilter, setCuisineFilter] = useState<CuisineType | "all">("all");
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [showOnlyReady, setShowOnlyReady] = useState(false);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [isPending, startTransition] = useTransition();
  const [activeIngIdx, setActiveIngIdx] = useState<number | null>(null);

  function getSuggestions(query: string): Ingredient[] {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return ingredients.filter((i) => i.name.toLowerCase().includes(q)).slice(0, 6);
  }

  // Sync local state after router.refresh() re-fetches server data
  useEffect(() => {
    setRecipes(initialRecipes);
  }, [initialRecipes]);

  const stockIndex = new Map(
    ingredients.map((i) => [i.name.toLowerCase(), i.in_stock])
  );

  const usedCuisines = Array.from(
    new Set(recipes.filter((r) => r.cuisine).map((r) => r.cuisine!))
  );
  const allTags = Array.from(new Set(recipes.flatMap((r) => r.tags)));

  const searchTerm = search.trim().toLowerCase();
  const filtered = recipes.filter((r) => {
    if (filter !== "all" && !r.meal_types.includes(filter)) return false;
    if (cuisineFilter !== "all" && r.cuisine !== cuisineFilter) return false;
    if (activeTags.length > 0 && !activeTags.every((t) => r.tags.includes(t))) return false;
    if (searchTerm && !r.title.toLowerCase().includes(searchTerm)) return false;
    if (showOnlyReady) {
      const tracked = r.ingredients.filter((ing) => stockIndex.has(ing.name.toLowerCase()));
      if (tracked.length === 0) return false;
      if (tracked.some((ing) => stockIndex.get(ing.name.toLowerCase()) === false)) return false;
    }
    return true;
  });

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

  function handleAdd() {
    if (!canSubmit()) return;

    const recipeIngredients: RecipeIngredient[] = form.ingredients
      .filter((i) => i.name.trim())
      .map((i) => ({
        name: i.name.trim(),
        quantity: parseFloat(i.quantity) || 0,
        unit: i.unit,
      }));
    const steps = form.steps.filter((s) => s.trim());

    startTransition(async () => {
      await createRecipe({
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
      });
      setAdding(false);
      setForm(EMPTY_FORM);
      router.refresh();
    });
  }

  function handleDelete(id: string) {
    setRecipes((rs) => rs.filter((r) => r.id !== id)); // optimistic
    startTransition(async () => {
      await deleteRecipe(id);
    });
  }

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div>
      {/* Search bar */}
      <div className="relative mb-4">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
        </svg>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher une recette…"
          className="w-full pl-9 pr-9 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-400 placeholder:text-gray-400"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            aria-label="Effacer la recherche"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Filters + add button */}
      <div className="flex items-start gap-3 mb-5">
        <div className="flex-1 min-w-0 space-y-2">
          {/* Meal type filters */}
          <div className="overflow-x-auto">
            <div className="flex gap-2 pb-1 min-w-max">
              <FilterPill active={filter === "all"} onClick={() => setFilter("all")}>
                Toutes
              </FilterPill>
              {ALL_MEAL_TYPES.map((mt) => (
                <FilterPill key={mt} active={filter === mt} onClick={() => setFilter(mt)}>
                  {MEAL_TYPE_EMOJIS[mt]} {MEAL_TYPE_LABELS[mt]}
                </FilterPill>
              ))}
              <button
                onClick={() => setShowOnlyReady((v) => !v)}
                className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  showOnlyReady
                    ? "bg-green-500 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                <span>✓</span>
                <span>Réalisable maintenant</span>
              </button>
            </div>
          </div>
          {/* Cuisine filters */}
          {usedCuisines.length > 0 && (
            <div className="overflow-x-auto">
              <div className="flex gap-2 pb-1 min-w-max">
                <FilterPill
                  active={cuisineFilter === "all"}
                  onClick={() => setCuisineFilter("all")}
                >
                  Toutes spécialités
                </FilterPill>
                {usedCuisines.map((c) => (
                  <FilterPill
                    key={c}
                    active={cuisineFilter === c}
                    onClick={() => setCuisineFilter(c)}
                  >
                    {CUISINE_LABELS[c]}
                  </FilterPill>
                ))}
              </div>
            </div>
          )}
          {/* Tag filters */}
          {allTags.length > 0 && (
            <div className="overflow-x-auto">
              <div className="flex items-center gap-2 pb-1 min-w-max">
                {allTags.map((tag) => {
                  const active = activeTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      onClick={() =>
                        setActiveTags((prev) =>
                          active ? prev.filter((t) => t !== tag) : [...prev, tag]
                        )
                      }
                      className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        active
                          ? "bg-gray-700 text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
                {activeTags.length > 0 && (
                  <button
                    onClick={() => setActiveTags([])}
                    className="flex-shrink-0 px-2 py-1.5 text-xs text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    Effacer
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
        <button
          onClick={() => {
            setAdding(true);
            setForm(EMPTY_FORM);
          }}
          disabled={isPending}
          className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-brand-500 text-white rounded-full text-sm font-medium hover:bg-brand-600 disabled:opacity-40 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span className="hidden sm:inline">Nouvelle recette</span>
        </button>
      </div>

      {/* Add form */}
      {adding && (
        <div className="mb-6 bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <h3 className="text-base font-semibold text-gray-800 mb-4">Nouvelle recette</h3>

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
                placeholder="Ex : Pâtes bolognaise"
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
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Kcal / portion
                </label>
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
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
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
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Ajouter une étape
              </button>
            </div>
          </div>

          {/* Form actions */}
          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setForm(EMPTY_FORM);
              }}
              className="px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleAdd}
              disabled={isPending || !canSubmit()}
              className="px-4 py-2 text-sm font-medium text-white bg-brand-500 rounded-lg hover:bg-brand-600 disabled:opacity-40 transition-colors"
            >
              {isPending ? "Enregistrement…" : "Enregistrer"}
            </button>
          </div>
        </div>
      )}

      {/* Recipe grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400 text-sm">
          {recipes.length === 0 ? (
            <p>
              Aucune recette pour l&apos;instant.{" "}
              <button
                onClick={() => setAdding(true)}
                className="text-brand-600 underline"
              >
                Créer la première →
              </button>
            </p>
          ) : searchTerm ? (
            <p>Aucune recette ne correspond à &ldquo;{search}&rdquo;.</p>
          ) : (
            <p>Aucune recette dans cette catégorie.</p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              isPending={isPending}
              onDelete={handleDelete}
              stockIndex={stockIndex}
            />
          ))}
        </div>
      )}
    </div>
  );
}
