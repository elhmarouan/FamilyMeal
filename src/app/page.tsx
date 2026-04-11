import Link from "next/link";

const sections = [
  {
    href: "/ingredients",
    title: "Ingrédients",
    description: "Gérez votre garde-manger et vos stocks.",
    icon: "🥦",
  },
  {
    href: "/recipes",
    title: "Recettes",
    description: "Parcourez et créez des recettes familiales.",
    icon: "📖",
  },
  {
    href: "/meal-plan",
    title: "Planning",
    description: "Planifiez les repas de la semaine.",
    icon: "📅",
  },
  {
    href: "/shopping",
    title: "Courses",
    description: "Gérez votre liste de courses.",
    icon: "🛒",
  },
];

export default function HomePage() {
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
          </Link>
        ))}
      </div>
    </div>
  );
}
