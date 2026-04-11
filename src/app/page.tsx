import { db } from "@/lib/repository";
import Link from "next/link";

export default async function HomePage() {
  const ingredients = await db.ingredients.list();
  const inStock = ingredients.filter((i) => i.in_stock).length;
  const outOfStock = ingredients.filter((i) => !i.in_stock).length;

  const sections = [
    {
      href: "/ingredients",
      title: "Ingrédients",
      description: "Gérez votre garde-manger et vos stocks.",
      icon: "🥦",
      badge:
        ingredients.length > 0
          ? `${inStock} en stock · ${outOfStock} épuisé${outOfStock !== 1 ? "s" : ""}`
          : null,
    },
    {
      href: "/recipes",
      title: "Recettes",
      description: "Parcourez et créez des recettes familiales.",
      icon: "📖",
      badge: null,
    },
    {
      href: "/meal-plan",
      title: "Planning",
      description: "Planifiez les repas de la semaine.",
      icon: "📅",
      badge: null,
    },
    {
      href: "/shopping",
      title: "Courses",
      description: "Gérez votre liste de courses.",
      icon: "🛒",
      badge: null,
    },
  ];

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-2">FamilyMeal</h1>
      <p className="text-gray-500 mb-8">
        Planifiez vos repas en famille, gérez votre garde-manger et laissez l&apos;IA vous suggérer des recettes.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {sections.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="block p-6 bg-white rounded-xl border border-gray-200 hover:border-brand-400 hover:shadow-sm transition-all"
          >
            <span className="text-3xl">{s.icon}</span>
            <h2 className="mt-3 text-lg font-semibold text-gray-800">{s.title}</h2>
            <p className="mt-1 text-sm text-gray-500">{s.description}</p>
            {s.badge && (
              <p className="mt-3 flex items-center gap-2 text-xs font-medium">
                <span className="text-green-600">{inStock} en stock</span>
                <span className="text-gray-300">·</span>
                <span className={outOfStock > 0 ? "text-red-500" : "text-gray-400"}>
                  {outOfStock} épuisé{outOfStock !== 1 ? "s" : ""}
                </span>
              </p>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
