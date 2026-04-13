import { db } from "@/lib/repository";
import WeeklyPlanner from "@/components/meal-plan/WeeklyPlanner";

export const dynamic = "force-dynamic";

function getWeekBounds(): { start: string; end: string } {
  const today = new Date();
  const day = today.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(today);
  monday.setDate(today.getDate() + diff);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { start: fmt(monday), end: fmt(sunday) };
}

export default async function MealPlanPage() {
  const { start, end } = getWeekBounds();
  const [mealPlans, recipes] = await Promise.all([
    db.mealPlans.list(start, end),
    db.recipes.list(),
  ]);

  return (
    <div className="animate-fade-in">
      <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 mb-8">
        Planning des repas
      </h1>
      <WeeklyPlanner
        initialMealPlans={mealPlans}
        initialWeekStart={start}
        recipes={recipes}
      />
    </div>
  );
}
