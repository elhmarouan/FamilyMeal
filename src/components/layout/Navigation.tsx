"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  Carrot,
  BookOpen,
  CalendarDays,
  ShoppingCart,
  LogOut,
} from "lucide-react";

const links = [
  { href: "/",            label: "Accueil",     icon: Home },
  { href: "/ingredients", label: "Ingrédients", icon: Carrot },
  { href: "/recipes",     label: "Recettes",    icon: BookOpen },
  { href: "/meal-plan",   label: "Planning",    icon: CalendarDays },
  { href: "/shopping",    label: "Courses",     icon: ShoppingCart },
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
      <nav className="hidden md:block sticky top-0 z-40 glass-strong border-b border-white/40">
        <div className="max-w-5xl mx-auto px-4 flex items-center gap-1 h-16">
          <Link href="/" className="flex items-center gap-2.5 mr-6 group">
            <Image
              src="/app-icon-preview.svg"
              alt="FamilyMeal"
              width={32}
              height={32}
              className="rounded-lg shadow-sm group-hover:shadow-glow transition-shadow duration-300"
            />
            <span className="font-bold text-lg text-gradient">FamilyMeal</span>
          </Link>

          <div className="flex items-center gap-0.5">
            {links.map((link) => {
              const isActive = pathname === link.href;
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? "text-brand-700 bg-brand-50/80"
                      : "text-gray-500 hover:text-gray-900 hover:bg-white/50"
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={isActive ? 2.5 : 2} />
                  {link.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-gradient-to-r from-brand-500 to-brand-400" />
                  )}
                </Link>
              );
            })}
          </div>

          <button
            onClick={handleLogout}
            className="ml-auto flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 transition-colors px-2.5 py-1.5 rounded-lg hover:bg-white/50"
          >
            <LogOut className="w-3.5 h-3.5" />
            Déconnexion
          </button>
        </div>
      </nav>

      {/* ── Mobile top bar (logo + logout) ─────────────────────────────── */}
      <nav className="md:hidden sticky top-0 z-40 glass-strong border-b border-white/40">
        <div className="px-4 h-14 flex items-center gap-2.5">
          <Image
            src="/app-icon-preview.svg"
            alt="FamilyMeal"
            width={28}
            height={28}
            className="rounded-lg shadow-sm"
          />
          <span className="font-bold text-gradient">FamilyMeal</span>
          <button
            onClick={handleLogout}
            className="ml-auto text-xs text-gray-400 hover:text-gray-600 transition-colors p-1.5 rounded-lg"
            title="Déconnexion"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </nav>

      {/* ── Mobile bottom tab bar ───────────────────────────────────────── */}
      <nav
        className="fixed bottom-0 left-0 right-0 md:hidden glass-strong border-t border-white/40 z-50"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex">
          {links.map((link) => {
            const isActive = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex-1 flex flex-col items-center justify-center py-2.5 gap-1 transition-all duration-200 ${
                  isActive ? "text-brand-600" : "text-gray-400 active:text-gray-600"
                }`}
              >
                <span className="relative">
                  <Icon
                    className={`w-5 h-5 transition-transform duration-200 ${
                      isActive ? "scale-110" : ""
                    }`}
                    strokeWidth={isActive ? 2.5 : 1.8}
                  />
                  {isActive && (
                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-brand-500" />
                  )}
                </span>
                <span className="text-[10px] font-medium leading-none">{link.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
