import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        brand: {
          50: "#fef9ee",
          100: "#fdf0d5",
          200: "#faddaa",
          300: "#f7c574",
          400: "#f3a33c",
          500: "#f08718",
          600: "#e16c0e",
          700: "#ba510e",
          800: "#943f12",
          900: "#783612",
          950: "#411a06",
        },
        surface: {
          50: "#fefdfb",
          100: "#fdf8f0",
          200: "#faf0e2",
        },
      },
      boxShadow: {
        glass: "0 4px 30px rgba(0, 0, 0, 0.04)",
        card: "0 1px 3px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.03)",
        "card-hover":
          "0 4px 12px rgba(0,0,0,0.06), 0 12px 28px rgba(0,0,0,0.05)",
        elevated:
          "0 8px 24px rgba(0,0,0,0.06), 0 20px 48px rgba(0,0,0,0.04)",
        glow: "0 0 24px rgba(240, 135, 24, 0.15)",
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      animation: {
        "fade-in": "fadeIn 0.4s ease-out",
        "fade-in-up": "fadeInUp 0.5s ease-out",
        "slide-up": "slideUp 0.3s ease-out",
        "scale-in": "scaleIn 0.2s ease-out",
        shimmer: "shimmer 2s infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideUp: {
          "0%": { transform: "translateY(100%)" },
          "100%": { transform: "translateY(0)" },
        },
        scaleIn: {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
