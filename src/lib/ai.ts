import type { CuisineType, Ingredient, MealType, Recipe, Unit } from "@/types";
import { CUISINE_LABELS, MEAL_TYPE_LABELS } from "@/types";

// ─── Mock suggestions ─────────────────────────────────────────────────────────

const MOCK_SUGGESTIONS: Omit<Recipe, "id" | "created_at">[] = [
  {
    title: "Vegetable Frittata",
    meal_types: ["breakfast", "lunch"],
    cuisine: null,
    image_url: null,
    prep_time: 25,
    kcal_per_serving: 280,
    ingredients: [
      { name: "Eggs", quantity: 4, unit: "piece" },
      { name: "Milk", quantity: 50, unit: "ml" },
      { name: "Tomatoes", quantity: 2, unit: "piece" },
    ],
    steps: [
      "Preheat oven to 180°C.",
      "Whisk eggs with milk, salt and pepper.",
      "Pour into an oiled oven-safe pan with sliced tomatoes.",
      "Bake 20 min until set.",
    ],
    tags: [],
    notes: null,
    source: "AI (mock)",
  },
  {
    title: "Chicken Pasta",
    meal_types: ["lunch", "dinner"],
    cuisine: null,
    image_url: null,
    prep_time: 30,
    kcal_per_serving: 540,
    ingredients: [
      { name: "Pasta", quantity: 200, unit: "g" },
      { name: "Chicken breast", quantity: 200, unit: "g" },
      { name: "Olive oil", quantity: 2, unit: "tbsp" },
    ],
    steps: [
      "Cook pasta in salted boiling water.",
      "Slice and sauté chicken in olive oil until golden.",
      "Toss pasta with chicken, season and serve.",
    ],
    tags: [],
    notes: null,
    source: "AI (mock)",
  },
  {
    title: "Tomato Soup",
    meal_types: ["lunch", "dinner"],
    cuisine: null,
    image_url: null,
    prep_time: 35,
    kcal_per_serving: 180,
    ingredients: [
      { name: "Tomatoes", quantity: 4, unit: "piece" },
      { name: "Olive oil", quantity: 1, unit: "tbsp" },
      { name: "Milk", quantity: 100, unit: "ml" },
    ],
    steps: [
      "Roast tomatoes with olive oil at 200°C for 25 min.",
      "Blend smooth, add milk, heat gently and season.",
    ],
    tags: [],
    notes: null,
    source: "AI (mock)",
  },
];

// ─── Real suggestions ─────────────────────────────────────────────────────────

async function getRealSuggestions(
  ingredients: Ingredient[]
): Promise<Omit<Recipe, "id" | "created_at">[]> {
  const { anthropic } = await import("./anthropic");

  const ingredientList = ingredients
    .filter((i) => i.in_stock)
    .map((i) => i.name)
    .join(", ");

  const message = await anthropic.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 1024,
    system:
      "You are a family meal planning assistant. Suggest recipes suitable for families with children based on available ingredients. Return only valid JSON.",
    messages: [
      {
        role: "user",
        content: `Based on these ingredients: ${ingredientList}

Suggest 3 family-friendly recipes. Return a JSON array where each item has:
- title: string
- meal_types: array of one or more of "breakfast" | "lunch" | "dinner" | "snack"
- image_url: null
- prep_time: number (minutes)
- kcal_per_serving: number
- ingredients: { name: string, quantity: number, unit: string }[]
- steps: string[]
- source: "AI"

Return only the JSON array, no extra text.`,
      },
    ],
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "[]";
  return JSON.parse(text);
}

// ─── Factory ──────────────────────────────────────────────────────────────────

function isMockMode(): boolean {
  return (
    process.env.NEXT_PUBLIC_USE_MOCK === "true" ||
    !process.env.ANTHROPIC_API_KEY
  );
}

export async function getSuggestions(
  ingredients: Ingredient[]
): Promise<Omit<Recipe, "id" | "created_at">[]> {
  if (isMockMode()) {
    await new Promise((r) => setTimeout(r, 600)); // simulate latency
    return MOCK_SUGGESTIONS;
  }
  return getRealSuggestions(ingredients);
}

// ─── Recipe generation ────────────────────────────────────────────────────────

export interface RecipeGenerationCriteria {
  cuisine: CuisineType | null;
  mealTypes: MealType[];
  tags: string[];
  freeformPrompt: string;
  maxPrepTime: number | null;
  maxKcal: number | null;
  useStockOnly: boolean;
  stockIngredients: string[];
}

const VALID_UNITS: readonly Unit[] = [
  "g", "kg", "ml", "l", "tsp", "tbsp", "cup", "piece", "bunch",
];

const VALID_MEAL_TYPES: readonly MealType[] = [
  "breakfast", "lunch", "dinner", "snack", "dessert",
];

function isValidCuisine(value: unknown): value is CuisineType {
  return typeof value === "string" && value in CUISINE_LABELS;
}

function sanitizeRecipe(
  raw: unknown,
  criteria: RecipeGenerationCriteria
): Omit<Recipe, "id" | "created_at"> {
  const r = (raw ?? {}) as Record<string, unknown>;

  const title = typeof r.title === "string" && r.title.trim() ? r.title.trim() : "Recette générée";

  const mealTypesRaw = Array.isArray(r.meal_types) ? r.meal_types : [];
  const meal_types: MealType[] = mealTypesRaw
    .filter((m): m is MealType => VALID_MEAL_TYPES.includes(m as MealType));
  if (meal_types.length === 0) {
    const fallback: MealType[] = criteria.mealTypes.length > 0 ? criteria.mealTypes : ["lunch"];
    meal_types.push(...fallback);
  }

  const cuisine: CuisineType | null = isValidCuisine(r.cuisine)
    ? r.cuisine
    : criteria.cuisine;

  const ingredientsRaw = Array.isArray(r.ingredients) ? r.ingredients : [];
  const ingredients = ingredientsRaw
    .map((ing): { name: string; quantity: number; unit: Unit } | null => {
      const i = (ing ?? {}) as Record<string, unknown>;
      const name = typeof i.name === "string" ? i.name.trim() : "";
      if (!name) return null;
      const quantity = typeof i.quantity === "number" ? i.quantity : parseFloat(String(i.quantity ?? "0")) || 0;
      const unit: Unit = VALID_UNITS.includes(i.unit as Unit) ? (i.unit as Unit) : "piece";
      return { name, quantity, unit };
    })
    .filter((ing): ing is { name: string; quantity: number; unit: Unit } => ing !== null);

  const stepsRaw = Array.isArray(r.steps) ? r.steps : [];
  const steps = stepsRaw
    .map((s) => (typeof s === "string" ? s.trim() : ""))
    .filter((s) => s.length > 0);

  const tagsRaw = Array.isArray(r.tags) ? r.tags : [];
  const tags = Array.from(
    new Set(
      [...criteria.tags, ...tagsRaw.filter((t): t is string => typeof t === "string" && t.trim().length > 0)]
        .map((t) => t.trim())
    )
  );

  const prep_time =
    typeof r.prep_time === "number" && r.prep_time > 0
      ? Math.round(r.prep_time)
      : null;
  const kcal_per_serving =
    typeof r.kcal_per_serving === "number" && r.kcal_per_serving > 0
      ? Math.round(r.kcal_per_serving)
      : null;

  const notes = typeof r.notes === "string" && r.notes.trim() ? r.notes.trim() : null;

  return {
    title,
    meal_types,
    cuisine,
    image_url: null,
    prep_time,
    kcal_per_serving,
    ingredients,
    steps,
    tags,
    notes,
    source: "AI",
  };
}

function buildGenerationPrompt(c: RecipeGenerationCriteria): string {
  const parts: string[] = [];

  parts.push("Génère UNE recette familiale détaillée en respectant les critères ci-dessous.");

  if (c.cuisine) {
    parts.push(`\nSpécialité culinaire requise : ${CUISINE_LABELS[c.cuisine].replace(/^[^\s]+\s/, "")} (clé: "${c.cuisine}")`);
  }
  if (c.mealTypes.length > 0) {
    const labels = c.mealTypes.map((m) => `"${m}" (${MEAL_TYPE_LABELS[m]})`).join(", ");
    parts.push(`\nType(s) de repas : ${labels}`);
  }
  if (c.tags.length > 0) {
    parts.push(`\nTags / contraintes à respecter : ${c.tags.join(", ")}`);
  }
  if (c.maxPrepTime != null) {
    parts.push(`\nTemps de préparation maximum : ${c.maxPrepTime} minutes`);
  }
  if (c.maxKcal != null) {
    parts.push(`\nKilocalories par portion maximum : ${c.maxKcal} kcal`);
  }
  if (c.useStockOnly && c.stockIngredients.length > 0) {
    parts.push(
      `\nN'utilise QUE les ingrédients suivants (déjà en stock dans le garde-manger), ` +
        `plus sel/poivre/eau qui sont toujours disponibles : ${c.stockIngredients.join(", ")}`
    );
  } else if (c.stockIngredients.length > 0) {
    parts.push(
      `\nIngrédients déjà en stock (à privilégier mais pas obligatoires) : ${c.stockIngredients.join(", ")}`
    );
  }
  if (c.freeformPrompt.trim()) {
    parts.push(`\nConsigne supplémentaire de l'utilisateur : ${c.freeformPrompt.trim()}`);
  }

  parts.push(`
Réponds UNIQUEMENT avec un objet JSON valide (pas de markdown, pas de texte avant ou après) au format :
{
  "title": "Titre de la recette en français",
  "meal_types": ["lunch", ...],          // sous-ensemble de "breakfast" | "lunch" | "dinner" | "snack" | "dessert"
  "cuisine": "italienne",                 // une parmi: marocaine, francaise, italienne, libanaise, asiatique, japonaise, indienne, mexicaine, espagnole, grecque, americaine, turque, antillaise — ou null
  "prep_time": 30,                        // minutes, entier positif
  "kcal_per_serving": 450,                // entier positif
  "ingredients": [
    { "name": "Nom de l'ingrédient", "quantity": 200, "unit": "g" }
  ],                                       // unit parmi: g, kg, ml, l, tsp, tbsp, cup, piece, bunch
  "steps": ["Étape 1...", "Étape 2..."],  // étapes en français, claires et concises
  "tags": ["rapide", "végétarien"],       // tags pertinents en minuscule, en français
  "notes": null                            // texte libre ou null
}

Règles :
- Tous les textes (titre, ingrédients, étapes, notes) sont en français.
- Quantités pour 4 personnes par défaut sauf indication contraire.
- Les étapes doivent être numérotables et autonomes.
- Reste réaliste sur le temps de préparation et le nombre de calories.`);

  return parts.join("\n");
}

function extractJsonBlock(text: string): string {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) return fence[1].trim();
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first !== -1 && last !== -1 && last > first) return text.slice(first, last + 1);
  return text.trim();
}

const MOCK_GENERATED: Omit<Recipe, "id" | "created_at"> = {
  title: "Tajine de poulet aux olives (généré par IA mock)",
  meal_types: ["lunch", "dinner"],
  cuisine: "marocaine",
  image_url: null,
  prep_time: 45,
  kcal_per_serving: 480,
  ingredients: [
    { name: "Cuisses de poulet", quantity: 4, unit: "piece" },
    { name: "Olives vertes", quantity: 150, unit: "g" },
    { name: "Citron confit", quantity: 1, unit: "piece" },
    { name: "Oignon", quantity: 2, unit: "piece" },
    { name: "Huile d'olive", quantity: 3, unit: "tbsp" },
    { name: "Gingembre", quantity: 1, unit: "tsp" },
    { name: "Curcuma", quantity: 1, unit: "tsp" },
  ],
  steps: [
    "Émincer les oignons et les faire revenir dans l'huile d'olive dans un tajine ou une cocotte.",
    "Ajouter le poulet, le gingembre et le curcuma, et faire dorer 5 minutes.",
    "Couvrir d'eau à mi-hauteur, ajouter le citron confit coupé en quartiers, et laisser mijoter 30 minutes à couvert.",
    "Ajouter les olives et poursuivre la cuisson 10 minutes.",
    "Rectifier l'assaisonnement et servir chaud avec du pain ou de la semoule.",
  ],
  tags: ["familial", "mijoté"],
  notes: null,
  source: "AI (mock)",
};

export async function generateRecipe(
  criteria: RecipeGenerationCriteria
): Promise<Omit<Recipe, "id" | "created_at">> {
  if (isMockMode()) {
    await new Promise((r) => setTimeout(r, 800));
    return sanitizeRecipe(MOCK_GENERATED, criteria);
  }

  const { anthropic } = await import("./anthropic");
  const message = await anthropic.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 2048,
    system:
      "Tu es un chef cuisinier qui aide une famille à planifier ses repas. " +
      "Tu génères des recettes complètes, réalistes et adaptées aux enfants quand pertinent. " +
      "Tu réponds toujours en JSON strict, sans markdown ni texte additionnel.",
    messages: [
      {
        role: "user",
        content: buildGenerationPrompt(criteria),
      },
    ],
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "{}";
  let parsed: unknown;
  try {
    parsed = JSON.parse(extractJsonBlock(text));
  } catch {
    throw new Error("L'IA n'a pas renvoyé un JSON valide.");
  }
  return sanitizeRecipe(parsed, criteria);
}
