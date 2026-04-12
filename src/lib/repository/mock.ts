import type { Ingredient, MealPlan, Recipe, ShoppingItem } from "@/types";
import type { Repository } from "../repository";

// ─── Persistent in-process store ─────────────────────────────────────────────
// Uses globalThis so data survives Next.js hot-module reloads in dev.

interface MockStore {
  ingredients: Ingredient[];
  recipes: Recipe[];
  mealPlans: MealPlan[];
  shoppingItems: ShoppingItem[];
}

const g = globalThis as typeof globalThis & { __mockStore?: MockStore };

function initStore(): MockStore {
  const now = new Date().toISOString();

  const ingredients: Ingredient[] = [
    { id: "ing-1", name: "Pâtes", category: "epicerie-seche", in_stock: true, created_at: now },
    { id: "ing-2", name: "Tomates", category: "legumes", in_stock: true, created_at: now },
    { id: "ing-3", name: "Escalope de poulet", category: "viandes-poissons", in_stock: false, created_at: now },
    { id: "ing-4", name: "Huile d'olive", category: "condiments-sauces", in_stock: true, created_at: now },
    { id: "ing-5", name: "Œufs", category: "produits-laitiers", in_stock: true, created_at: now },
    { id: "ing-6", name: "Lait", category: "produits-laitiers", in_stock: false, created_at: now },
  ];

  const recipes: Recipe[] = [
    {
      id: "rec-1",
      title: "Pâtes bolognaise",
      meal_types: ["lunch", "dinner"],
      cuisine: "italienne",
      image_url: null,
      prep_time: 25,
      kcal_per_serving: 520,
      ingredients: [
        { name: "Pâtes", quantity: 200, unit: "g" },
        { name: "Tomates", quantity: 2, unit: "piece" },
        { name: "Huile d'olive", quantity: 2, unit: "tbsp" },
      ],
      steps: [
        "Faire bouillir de l'eau salée et cuire les pâtes al dente.",
        "Faire revenir les tomates coupées en dés dans l'huile d'olive 10 min.",
        "Mélanger la sauce avec les pâtes égouttées et servir.",
      ],
      tags: [],
      notes: null,
      source: "mock",
      created_at: now,
    },
    {
      id: "rec-2",
      title: "Œufs brouillés",
      meal_types: ["breakfast", "snack"],
      cuisine: "francaise",
      image_url: null,
      prep_time: 10,
      kcal_per_serving: 220,
      ingredients: [
        { name: "Œufs", quantity: 3, unit: "piece" },
        { name: "Lait", quantity: 50, unit: "ml" },
      ],
      steps: [
        "Battre les œufs avec le lait, le sel et le poivre.",
        "Cuire à feu doux en remuant doucement jusqu'à prise.",
      ],
      tags: [],
      notes: null,
      source: "mock",
      created_at: now,
    },
    {
      id: "rec-3",
      title: "Poulet grillé",
      meal_types: ["lunch", "dinner"],
      cuisine: null,
      image_url: null,
      prep_time: 40,
      kcal_per_serving: 380,
      ingredients: [
        { name: "Escalope de poulet", quantity: 300, unit: "g" },
        { name: "Huile d'olive", quantity: 1, unit: "tbsp" },
      ],
      steps: [
        "Mariner le poulet dans l'huile d'olive, sel, poivre et ail 30 min.",
        "Griller 6 min de chaque côté à feu moyen-vif.",
      ],
      tags: [],
      notes: null,
      source: "mock",
      created_at: now,
    },
  ];

  const today = new Date().toISOString().split("T")[0];
  const mealPlans: MealPlan[] = [
    {
      id: "mp-1",
      date: today,
      meal_type: "lunch",
      recipe_id: "rec-1",
      recipe: recipes[0],
      created_at: now,
    },
    {
      id: "mp-2",
      date: today,
      meal_type: "breakfast",
      recipe_id: "rec-2",
      recipe: recipes[1],
      created_at: now,
    },
  ];

  const shoppingItems: ShoppingItem[] = [
    { id: "si-1", ingredient_id: "ing-3", name: "Escalope de poulet", category: "viandes-poissons", checked: false, created_at: now },
    { id: "si-2", ingredient_id: "ing-6", name: "Lait", category: "produits-laitiers", checked: false, created_at: now },
  ];

  return { ingredients, recipes, mealPlans, shoppingItems };
}

function getStore(): MockStore {
  if (!g.__mockStore) g.__mockStore = initStore();
  return g.__mockStore;
}

function uuid(): string {
  return crypto.randomUUID();
}

// ─── Mock implementation ──────────────────────────────────────────────────────

export const mockRepository: Repository = {
  ingredients: {
    async list() {
      return [...getStore().ingredients];
    },
    async create(data) {
      const item: Ingredient = {
        id: uuid(),
        category: null,
        in_stock: true,
        created_at: new Date().toISOString(),
        ...data,
      };
      getStore().ingredients.push(item);
      return item;
    },
    async update(id, data) {
      const store = getStore();
      const idx = store.ingredients.findIndex((i) => i.id === id);
      if (idx === -1) throw new Error(`Ingrédient ${id} introuvable`);
      store.ingredients[idx] = { ...store.ingredients[idx], ...data };
      return store.ingredients[idx];
    },
    async delete(id) {
      const store = getStore();
      store.ingredients = store.ingredients.filter((i) => i.id !== id);
    },
  },

  recipes: {
    async list() {
      return [...getStore().recipes];
    },
    async get(id) {
      return getStore().recipes.find((r) => r.id === id) ?? null;
    },
    async create(data) {
      const item: Recipe = { id: uuid(), created_at: new Date().toISOString(), ...data };
      getStore().recipes.push(item);
      return item;
    },
    async update(id, data) {
      const store = getStore();
      const idx = store.recipes.findIndex((r) => r.id === id);
      if (idx === -1) throw new Error(`Recette ${id} introuvable`);
      store.recipes[idx] = { ...store.recipes[idx], ...data };
      store.mealPlans = store.mealPlans.map((m) =>
        m.recipe_id === id ? { ...m, recipe: store.recipes[idx] } : m
      );
      return store.recipes[idx];
    },
    async delete(id) {
      const store = getStore();
      store.recipes = store.recipes.filter((r) => r.id !== id);
      store.mealPlans = store.mealPlans.filter((m) => m.recipe_id !== id);
    },
  },

  mealPlans: {
    async list(start, end) {
      return getStore().mealPlans.filter((m) => m.date >= start && m.date <= end);
    },
    async create(data) {
      const store = getStore();
      const recipe = store.recipes.find((r) => r.id === data.recipe_id) ?? undefined;
      const item: MealPlan = { id: uuid(), created_at: new Date().toISOString(), recipe, ...data };
      store.mealPlans.push(item);
      return item;
    },
    async delete(id) {
      const store = getStore();
      store.mealPlans = store.mealPlans.filter((m) => m.id !== id);
    },
  },

  shoppingItems: {
    async list() {
      return [...getStore().shoppingItems];
    },
    async create(data) {
      const item: ShoppingItem = {
        id: uuid(),
        ingredient_id: null,
        category: null,
        checked: false,
        created_at: new Date().toISOString(),
        ...data,
      };
      getStore().shoppingItems.push(item);
      return item;
    },
    async update(id, data) {
      const store = getStore();
      const idx = store.shoppingItems.findIndex((i) => i.id === id);
      if (idx === -1) throw new Error(`Article ${id} introuvable`);
      store.shoppingItems[idx] = { ...store.shoppingItems[idx], ...data };
      return store.shoppingItems[idx];
    },
    async delete(id) {
      const store = getStore();
      store.shoppingItems = store.shoppingItems.filter((i) => i.id !== id);
    },
  },
};
