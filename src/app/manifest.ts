import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FamilyMeal",
    short_name: "FamilyMeal",
    description: "Gérez les ingrédients de la famille, planifiez les repas et générez la liste de courses.",
    start_url: "/",
    display: "standalone",
    background_color: "#f08718",
    theme_color: "#e16c0e",
    icons: [
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
      {
        src: "/app-icon-preview.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
