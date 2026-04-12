"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import type { MealPlan, MealType, Recipe } from "@/types";
import { MEAL_TYPE_LABELS } from "@/types";
import {
  getMealPlansForWeek,
  addMealPlan,
  removeMealPlan,
} from "@/app/meal-plan/actions";

const MEAL_TYPES: MealType[] = ["breakfast", "lunch", "dinner", "snack", "dessert"];

const MEAL_TYPE_EMOJIS: Record<MealType, string> = {
  breakfast: "☀️",
  lunch: "🍽️",
  dinner: "🌙",
  snack: "🍎",
  dessert: "🍰",
};

const CARD_GRADIENTS = [
  "from-orange-400 to-rose-400",
  "from-sky-400 to-indigo-400",
  "from-emerald-400 to-teal-400",
  "from-amber-400 to-orange-400",
  "from-violet-400 to-purple-400",
  "from-pink-400 to-rose-400",
  "from-lime-400 to-green-400",
  "from-cyan-400 to-sky-400",
];

function cardGradient(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return CARD_GRADIENTS[hash % CARD_GRADIENTS.length];
}

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function getMondayOf(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  d.setHours(0, 0, 0, 0);
  return d;
}

function getWeekDays(monday: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

function isToday(d: Date): boolean {
  return toDateStr(d) === toDateStr(new Date());
}

function isPastDate(d: Date): boolean {
  return toDateStr(d) < toDateStr(new Date());
}

interface Props {
  initialMealPlans: MealPlan[];
  initialWeekStart: string;
  recipes: Recipe[];
}

type PickerState = { date: string; mealType: MealType };

export default function WeeklyPlanner({
  initialMealPlans,
  initialWeekStart,
  recipes,
}: Props) {
  const [weekMonday, setWeekMonday] = useState<Date>(
    () => new Date(initialWeekStart + "T00:00:00")
  );
  const [mealPlans, setMealPlans] = useState<MealPlan[]>(initialMealPlans);
  const [isPending, startTransition] = useTransition();
  const [picker, setPicker] = useState<PickerState | null>(null);
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (picker) {
      setSearch("");
      setTimeout(() => searchRef.current?.focus(), 50);
    }
  }, [picker]);

  const weekDays = getWeekDays(weekMonday);

  function loadWeek(newMonday: Date) {
    const start = toDateStr(newMonday);
    const end = toDateStr(addDays(newMonday, 6));
    setWeekMonday(newMonday);
    setPicker(null);
    startTransition(async () => {
      const plans = await getMealPlansForWeek(start, end);
      setMealPlans(plans);
    });
  }

  function getMealPlanForSlot(date: string, mealType: MealType): MealPlan | undefined {
    return mealPlans.find((m) => m.date === date && m.meal_type === mealType);
  }

  function handleAssignRecipe(recipeId: string) {
    if (!picker) return;
    const { date, mealType } = picker;
    const recipe = recipes.find((r) => r.id === recipeId);
    if (!recipe) return;

    const existingPlan = getMealPlanForSlot(date, mealType);
    const tempId = `temp-${Date.now()}`;
    const tempPlan: MealPlan = {
      id: tempId,
      date,
      meal_type: mealType,
      recipe_id: recipeId,
      recipe,
      created_at: new Date().toISOString(),
    };

    setMealPlans((prev) => [
      ...prev.filter((m) => !(m.date === date && m.meal_type === mealType)),
      tempPlan,
    ]);
    setPicker(null);

    startTransition(async () => {
      if (existingPlan) await removeMealPlan(existingPlan.id);
      const newPlan = await addMealPlan(date, mealType, recipeId);
      setMealPlans((prev) => prev.map((m) => (m.id === tempId ? newPlan : m)));
    });
  }

  function handleRemove(plan: MealPlan) {
    setMealPlans((prev) => prev.filter((m) => m.id !== plan.id));
    startTransition(async () => {
      await removeMealPlan(plan.id);
    });
  }

  const isCurrentWeek =
    toDateStr(weekMonday) === toDateStr(getMondayOf(new Date()));

  const weekLabel = (() => {
    const s = weekDays[0].toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
    });
    const e = weekDays[6].toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    return `${s} – ${e}`;
  })();

  const pickerRecipes = picker
    ? recipes.filter(
        (r) =>
          r.meal_types.includes(picker.mealType) &&
          (!search || r.title.toLowerCase().includes(search.toLowerCase()))
      )
    : [];

  return (
    <div>
      {/* Week navigation */}
      <div className="flex items-center gap-3 mb-5">
        <button
          onClick={() => loadWeek(addDays(weekMonday, -7))}
          disabled={isPending}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-900 disabled:opacity-40"
          aria-label="Semaine précédente"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div className="flex-1 text-center">
          <p className="font-semibold text-gray-900 text-sm">{weekLabel}</p>
          {isCurrentWeek ? (
            <p className="text-xs text-brand-600 font-medium mt-0.5">Semaine actuelle</p>
          ) : (
            <button
              onClick={() => loadWeek(getMondayOf(new Date()))}
              className="text-xs text-brand-600 hover:underline mt-0.5"
            >
              Revenir à cette semaine
            </button>
          )}
        </div>

        <button
          onClick={() => loadWeek(addDays(weekMonday, 7))}
          disabled={isPending}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-900 disabled:opacity-40"
          aria-label="Semaine suivante"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Calendar grid */}
      <div
        className={`transition-opacity duration-150 ${
          isPending ? "opacity-50 pointer-events-none" : ""
        }`}
      >
        <div className="overflow-x-auto -mx-4 px-4 pb-2">
          <div style={{ minWidth: "480px" }}>
            {/* Meal type headers */}
            <div
              className="grid gap-1 mb-2"
              style={{ gridTemplateColumns: "80px repeat(5, 1fr)" }}
            >
              <div />
              {MEAL_TYPES.map((mealType) => (
                <div
                  key={mealType}
                  className="rounded-lg py-1.5 text-center text-xs font-medium leading-tight bg-gray-100 text-gray-600"
                >
                  <div className="text-base leading-none">
                    {MEAL_TYPE_EMOJIS[mealType]}
                  </div>
                  <div className="hidden sm:block mt-0.5">
                    {MEAL_TYPE_LABELS[mealType]}
                  </div>
                </div>
              ))}
            </div>

            {/* Day rows */}
            {weekDays.map((d) => {
              const dateStr = toDateStr(d);
              const past = isPastDate(d);
              return (
                <div
                  key={dateStr}
                  className="grid gap-1 mb-1"
                  style={{ gridTemplateColumns: "80px repeat(5, 1fr)" }}
                >
                  {/* Day label */}
                  <div
                    className={`flex flex-col items-center justify-center rounded-lg py-1 text-center text-xs font-medium leading-tight ${
                      isToday(d)
                        ? "bg-brand-500 text-white"
                        : past
                        ? "bg-gray-50 text-gray-400"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    <div className="capitalize">
                      {d
                        .toLocaleDateString("fr-FR", { weekday: "short" })
                        .replace(".", "")}
                    </div>
                    <div className="font-bold text-sm">{d.getDate()}</div>
                  </div>

                  {/* Meal cells */}
                  {MEAL_TYPES.map((mealType) => {
                    const plan = getMealPlanForSlot(dateStr, mealType);
                    return (
                      <div key={mealType} className="h-[68px]">
                        {plan ? (
                          <FilledCell
                            plan={plan}
                            gradient={cardGradient(plan.recipe_id)}
                            readOnly={past}
                            onRemove={() => handleRemove(plan)}
                            onReplace={() =>
                              setPicker({ date: dateStr, mealType })
                            }
                          />
                        ) : (
                          <EmptyCell
                            disabled={past}
                            onClick={() =>
                              setPicker({ date: dateStr, mealType })
                            }
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recipe picker — bottom sheet on mobile, centered modal on desktop */}
      {picker && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/40"
          onClick={() => setPicker(null)}
        >
          <div
            className="bg-white w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl shadow-xl flex flex-col"
            style={{ maxHeight: "70vh" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-4 pt-4 pb-3 border-b border-gray-100 flex-shrink-0">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-sm font-semibold text-gray-800">
                    {MEAL_TYPE_EMOJIS[picker.mealType]}{" "}
                    {MEAL_TYPE_LABELS[picker.mealType]}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5 capitalize">
                    {new Date(picker.date + "T00:00:00").toLocaleDateString(
                      "fr-FR",
                      { weekday: "long", day: "numeric", month: "long" }
                    )}
                  </p>
                </div>
                <button
                  onClick={() => setPicker(null)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <input
                ref={searchRef}
                type="text"
                placeholder="Rechercher une recette…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent"
              />
            </div>

            {/* Recipe list */}
            <div className="overflow-y-auto flex-1 p-2">
              {pickerRecipes.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-8">
                  {search ? "Aucune recette trouvée" : "Aucune recette disponible"}
                </p>
              ) : (
                pickerRecipes.map((recipe) => (
                  <button
                    key={recipe.id}
                    onClick={() => handleAssignRecipe(recipe.id)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-brand-50 transition-colors text-left group"
                  >
                    {recipe.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={recipe.image_url}
                        alt=""
                        className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                      />
                    ) : (
                      <div
                        className={`w-10 h-10 rounded-lg bg-gradient-to-br ${cardGradient(recipe.id)} flex-shrink-0`}
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">
                        {recipe.title}
                      </p>
                      <p className="text-xs text-gray-400">
                        {[
                          recipe.prep_time ? `${recipe.prep_time} min` : null,
                          recipe.kcal_per_serving
                            ? `${recipe.kcal_per_serving} kcal`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(" · ") ||
                          recipe.meal_types
                            .map((t) => MEAL_TYPE_LABELS[t])
                            .join(", ")}
                      </p>
                    </div>
                    <svg
                      className="w-4 h-4 text-gray-300 group-hover:text-brand-500 flex-shrink-0 transition-colors"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 4v16m8-8H4"
                      />
                    </svg>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function FilledCell({
  plan,
  gradient,
  readOnly,
  onRemove,
  onReplace,
}: {
  plan: MealPlan;
  gradient: string;
  readOnly: boolean;
  onRemove: () => void;
  onReplace: () => void;
}) {
  const title = plan.recipe?.title ?? "Recette";
  return (
    <div
      className={`relative w-full h-full rounded-lg overflow-hidden group ${readOnly ? "cursor-default" : "cursor-pointer"}`}
      onClick={readOnly ? undefined : onReplace}
    >
      {plan.recipe?.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={plan.recipe.image_url}
          alt=""
          className={`absolute inset-0 w-full h-full object-cover ${readOnly ? "opacity-50 grayscale" : ""}`}
        />
      ) : (
        <div className={`absolute inset-0 bg-gradient-to-br ${gradient} ${readOnly ? "opacity-40" : ""}`} />
      )}
      {/* Text overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex items-end p-1.5">
        <span className="text-white text-[10px] font-medium leading-tight line-clamp-2">
          {title}
        </span>
      </div>
      {/* Remove button — hidden for past dates */}
      {!readOnly && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="absolute top-1 right-1 w-5 h-5 bg-white/80 hover:bg-white rounded-full items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hidden sm:flex"
          title="Retirer"
        >
          <svg
            className="w-3 h-3 text-gray-700"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.5}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      )}
    </div>
  );
}

function EmptyCell({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  if (disabled) {
    return (
      <div className="w-full h-full rounded-lg border border-dashed border-gray-100 bg-gray-50/50" />
    );
  }
  return (
    <button
      onClick={onClick}
      className="w-full h-full rounded-lg border border-dashed border-gray-200 flex items-center justify-center hover:border-brand-400 hover:bg-brand-50 transition-colors group focus:outline-none focus:ring-2 focus:ring-brand-400"
    >
      <svg
        className="w-4 h-4 text-gray-300 group-hover:text-brand-500 transition-colors"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 4v16m8-8H4"
        />
      </svg>
    </button>
  );
}
