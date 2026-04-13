import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navigation from "@/components/layout/Navigation";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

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
    <html lang="fr" className={inter.variable}>
      <body className="min-h-screen font-sans text-gray-900 antialiased">
        <Navigation />
        {/* pb-24 on mobile reserves space above the fixed bottom tab bar */}
        <main className="max-w-5xl mx-auto px-4 py-6 pb-28 md:py-10 md:pb-10">
          {children}
        </main>
      </body>
    </html>
  );
}
