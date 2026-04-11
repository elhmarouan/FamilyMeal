import { getSuggestions } from "@/lib/ai";
import { db } from "@/lib/repository";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    const ingredients = await db.ingredients.list();
    const suggestions = await getSuggestions(ingredients);
    return NextResponse.json({ suggestions });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
