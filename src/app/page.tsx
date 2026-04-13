import { db } from "@/lib/repository";
import Link from "next/link";
import {
  Carrot,
  BookOpen,
  CalendarDays,
  ShoppingCart,
} from "lucide-react";

export const dynamic = "force-dynamic";

const CARD_STYLES = [
  { gradient: "from-orange-500 to-amber-400",  lightBg: "bg-orange-50" },
  { gradient: "from-emerald-500 to-teal-400",  lightBg: "bg-emerald-50" },
  { gradient: "from-blue-500 to-indigo-400",   lightBg: "bg-blue-50" },
  { gradient: "from-violet-500 to-purple-400", lightBg: "bg-violet-50" },
];

export default async function HomePage() {
  const [ingredients, shoppingItems] = await Promise.all([
    db.ingredients.list(),
    db.shoppingItems.list(),
  ]);

  const inStock = ingredients.filter((i) => i.in_stock).length;
  const outOfStock = ingredients.filter((i) => !i.in_stock).length;

  const toBuy = shoppingItems.filter((i) => !i.checked).length;
  const bought = shoppingItems.filter((i) => i.checked).length;

  const sections = [
    {
      href: "/ingredients",
      title: "Ingrédients",
      description: "Gérez votre garde-manger et vos stocks.",
      Icon: Carrot,
      style: CARD_STYLES[0],
      badge: ingredients.length > 0 ? (
        <div className="mt-4 flex items-center gap-2 text-xs font-medium">
          <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-50 text-green-600">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
            {inStock} en stock
          </span>
          {outOfStock > 0 && (
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-50 text-red-500">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
              {outOfStock} épuisé{outOfStock !== 1 ? "s" : ""}
            </span>
          )}
        </div>
      ) : null,
    },
    {
      href: "/recipes",
      title: "Recettes",
      description: "Parcourez et créez des recettes familiales.",
      Icon: BookOpen,
      style: CARD_STYLES[1],
      badge: null,
    },
    {
      href: "/meal-plan",
      title: "Planning",
      description: "Planifiez les repas de la semaine.",
      Icon: CalendarDays,
      style: CARD_STYLES[2],
      badge: null,
    },
    {
      href: "/shopping",
      title: "Courses",
      description: "Gérez votre liste de courses.",
      Icon: ShoppingCart,
      style: CARD_STYLES[3],
      badge: shoppingItems.length > 0 ? (
        <div className="mt-4 flex items-center gap-2 text-xs font-medium">
          {toBuy > 0 && (
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-brand-50 text-brand-600">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
              {toBuy} à acheter
            </span>
          )}
          {bought > 0 && (
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-50 text-green-600">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
              {bought} acheté{bought !== 1 ? "s" : ""}
            </span>
          )}
        </div>
      ) : null,
    },
  ];

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <div className="mb-10">
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mb-3">
          <span className="text-gradient">FamilyMeal</span>
        </h1>
        <p className="text-gray-500 text-lg max-w-lg leading-relaxed">
          Planifiez vos repas en famille, gérez votre garde-manger et laissez l&apos;IA vous suggérer des recettes.
        </p>
      </div>

      {/* Section cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {sections.map((s, idx) => {
          const Icon = s.Icon;
          return (
            <Link
              key={s.href}
              href={s.href}
              className="group card border-gradient p-6 hover:shadow-card-hover hover:-translate-y-0.5"
              style={{ animationDelay: `${idx * 80}ms` }}
            >
              <div className={`inline-flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br ${s.style.gradient} text-white shadow-sm group-hover:shadow-glow transition-shadow duration-300`}>
                <Icon className="w-5 h-5" strokeWidth={2} />
              </div>
              <h2 className="mt-4 text-lg font-bold text-gray-900 group-hover:text-brand-700 transition-colors">
                {s.title}
              </h2>
              <p className="mt-1 text-sm text-gray-500 leading-relaxed">{s.description}</p>
              {s.badge}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
