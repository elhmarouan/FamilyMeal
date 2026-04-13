"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const links = [
  { href: "/",            label: "Accueil",      icon: "🏠" },
  { href: "/ingredients", label: "Ingrédients",  icon: "🥦" },
  { href: "/recipes",     label: "Recettes",     icon: "📖" },
  { href: "/meal-plan",   label: "Planning",     icon: "📅" },
  { href: "/shopping",    label: "Courses",      icon: "🛒" },
];

export default function Navigation() {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname === "/login") return null;

  async function handleLogout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <>
      {/* ── Desktop top nav ─────────────────────────────────────────────── */}
      <nav className="hidden md:block bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 flex items-center gap-1 h-14">
          <div className="flex items-center gap-2 mr-4">
            <Image src="/app-icon-preview.svg" alt="FamilyMeal" width={28} height={28} className="rounded-md" />
            <span className="font-bold text-brand-600">FamilyMeal</span>
          </div>
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                pathname === link.href
                  ? "bg-brand-50 text-brand-700"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <button
            onClick={handleLogout}
            className="ml-auto text-xs text-gray-400 hover:text-gray-600 transition-colors px-2 py-1"
          >
            Déconnexion
          </button>
        </div>
      </nav>

      {/* ── Mobile top bar (logo + logout) ─────────────────────────────── */}
      <nav className="md:hidden bg-white border-b border-gray-200">
        <div className="px-4 h-12 flex items-center gap-2">
          <Image src="/app-icon-preview.svg" alt="FamilyMeal" width={24} height={24} className="rounded-md" />
          <span className="font-bold text-brand-600">FamilyMeal</span>
          <button
            onClick={handleLogout}
            className="ml-auto text-xs text-gray-400 hover:text-gray-600 transition-colors p-1"
            title="Déconnexion"
          >
            Déconnexion
          </button>
        </div>
      </nav>

      {/* ── Mobile bottom tab bar ───────────────────────────────────────── */}
      <nav
        className="fixed bottom-0 left-0 right-0 md:hidden bg-white border-t border-gray-200 z-50"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex">
          {links.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 transition-colors ${
                  isActive ? "text-brand-600" : "text-gray-400 active:text-gray-600"
                }`}
              >
                <span className="text-2xl leading-none">{link.icon}</span>
                <span className="text-[10px] font-medium leading-none">{link.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
