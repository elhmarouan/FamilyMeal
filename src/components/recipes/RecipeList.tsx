"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { CuisineType, Ingredient, MealType, Recipe, RecipeIngredient, Unit } from "@/types";
import { CUISINE_LABELS, INGREDIENT_CATEGORIES, MEAL_TYPE_LABELS } from "@/types";
import { createRecipe, deleteRecipe } from "@/app/recipes/actions";
import { TagInput } from "./TagInput";
import {
  Search,
  X,
  Plus,
  Trash2,
  Clock,
  Flame,
  Check,
  Sparkles,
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

function buildGenerateHref({
  filter,
  cuisineFilter,
  activeTags,
  showOnlyReady,
}: {
  filter: MealType | "all";
  cuisineFilter: CuisineType | "all";
  activeTags: string[];
  showOnlyReady: boolean;
}): string {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("mealType", filter);
  if (cuisineFilter !== "all") params.set("cuisine", cuisineFilter);
  if (activeTags.length > 0) params.set("tags", activeTags.join(","));
  if (showOnlyReady) params.set("stock", "1");
  const qs = params.toString();
  return qs ? `/recipes/generate?${qs}` : "/recipes/generate";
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
      className={`pill ${active ? "pill-active" : "pill-inactive"}`}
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
      className="group card overflow-hidden border-gradient hover:-translate-y-1 hover:shadow-card-hover"
    >
      {/* Image / placeholder */}
      <div className="relative aspect-video overflow-hidden">
        {recipe.image_url ? (
          <Image
            src={recipe.image_url}
            alt={recipe.title}
            fill
            unoptimized
            className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${cardGradient(recipe.id)} flex items-center justify-center`}
          >
            <span className="text-4xl opacity-60">🍽️</span>
          </div>
        )}
        {/* Delete — visible on hover */}
        <button
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete(recipe.id); }}
          disabled={isPending}
          title="Supprimer"
          className="absolute top-2.5 right-2.5 p-2 glass rounded-xl text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all duration-200 disabled:opacity-40"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-bold text-gray-800 leading-tight mb-2 group-hover:text-brand-700 transition-colors">
          {recipe.title}
        </h3>

        {(recipe.meal_types.length > 0 || recipe.cuisine) && (
          <div className="flex flex-wrap gap-1 mb-3">
            {recipe.meal_types.map((mt) => (
              <span
                key={mt}
                className="px-2 py-0.5 bg-brand-50/80 text-brand-700 text-xs font-semibold rounded-full"
              >
                {MEAL_TYPE_EMOJIS[mt]} {MEAL_TYPE_LABELS[mt]}
              </span>
            ))}
            {recipe.cuisine && (
              <span className="px-2 py-0.5 bg-gray-100/80 text-gray-600 text-xs font-semibold rounded-full">
                {CUISINE_LABELS[recipe.cuisine]}
              </span>
            )}
          </div>
        )}

        {recipe.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {recipe.tags.map((tag) => (
              <span key={tag} className="px-2 py-0.5 bg-gray-100/60 text-gray-500 text-xs rounded-full">
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-3 text-xs text-gray-500">
          {recipe.prep_time != null && (
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {recipe.prep_time} min
            </span>
          )}
          {recipe.kcal_per_serving != null && (
            <span className="flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" />
              {recipe.kcal_per_serving} kcal
            </span>
          )}
          <span className="ml-auto text-gray-400">{recipe.ingredients.length} ingr.</span>
          {outOfStock > 0 && (
            <span className="font-semibold text-red-500">
              {outOfStock} manquant{outOfStock > 1 ? "s" : ""}
            </span>
          )}
          {allReady && (
            <span className="flex items-center gap-1 font-semibold text-green-600">
              <Check className="w-3.5 h-3.5" />
              Prêt
            </span>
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
      <div className="relative mb-5">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher une recette..."
          className="input !pl-10 !pr-10"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 rounded-lg transition-colors"
            aria-label="Effacer la recherche"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Filters + add button */}
      <div className="flex items-start gap-3 mb-6">
        <div className="flex-1 min-w-0 space-y-2.5">
          {/* Meal type filters */}
          <div className="overflow-x-auto no-scrollbar">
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
                className={`pill ${
                  showOnlyReady
                    ? "bg-green-500 text-white shadow-sm"
                    : "pill-inactive"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  Réalisable maintenant
                </span>
              </button>
            </div>
          </div>
          {/* Cuisine filters */}
          {usedCuisines.length > 0 && (
            <div className="overflow-x-auto no-scrollbar">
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
            <div className="overflow-x-auto no-scrollbar">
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
                      className={`pill ${
                        active
                          ? "bg-gray-800 text-white shadow-sm"
                          : "pill-inactive"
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
        <div className="flex flex-shrink-0 items-start gap-2">
          <Link
            href={buildGenerateHref({
              filter,
              cuisineFilter,
              activeTags,
              showOnlyReady,
            })}
            className="btn-ghost !py-2 border border-brand-200/80 text-brand-700 hover:bg-brand-50/80"
            title="Générer une recette avec l'IA (basée sur tes filtres actifs)"
          >
            <Sparkles className="w-4 h-4" />
            <span className="hidden sm:inline">Générer avec IA</span>
          </Link>
          <button
            onClick={() => {
              setAdding(true);
              setForm(EMPTY_FORM);
            }}
            disabled={isPending}
            className="btn-primary !py-2"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Nouvelle recette</span>
          </button>
        </div>
      </div>

      {/* Add form */}
      {adding && (
        <div className="mb-8 card p-6 animate-scale-in">
          <h3 className="text-lg font-bold text-gray-900 mb-5">Nouvelle recette</h3>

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
                placeholder="Ex : Pâtes bolognaise"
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
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Kcal / portion
                </label>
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
              onClick={() => {
                setAdding(false);
                setForm(EMPTY_FORM);
              }}
              className="btn-ghost"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleAdd}
              disabled={isPending || !canSubmit()}
              className="btn-primary"
            >
              {isPending ? "Enregistrement..." : "Enregistrer"}
            </button>
          </div>
        </div>
      )}

      {/* Recipe grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 text-gray-400 text-sm">
          {recipes.length === 0 ? (
            <p>
              Aucune recette pour l&apos;instant.{" "}
              <button
                onClick={() => setAdding(true)}
                className="text-brand-600 font-semibold hover:underline"
              >
                Créer la première
              </button>
            </p>
          ) : searchTerm ? (
            <p>Aucune recette ne correspond à &ldquo;{search}&rdquo;.</p>
          ) : (
            <p>Aucune recette dans cette catégorie.</p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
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
