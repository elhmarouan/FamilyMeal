import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navigation from "@/components/layout/Navigation";

export const metadata: Metadata = {
  title: "FamilyMeal",
  description: "Family meal planner powered by AI",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#e16c0e",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-gray-50">
        <Navigation />
        {/* pb-24 on mobile reserves space above the fixed bottom tab bar */}
        <main className="max-w-5xl mx-auto px-4 py-6 pb-24 md:py-8 md:pb-8">{children}</main>
      </body>
    </html>
  );
}
