import type { Ingredient, Recipe } from "@/types";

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
