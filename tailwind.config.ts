import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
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
      },
    },
  },
  plugins: [],
};

export default config;
