import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "PokéForge AI — Criaturas y cartas TCG",
    short_name: "PokéForge",
    description:
      "Forja criaturas imaginarias con IA, conviértelas en cartas TCG coleccionables y abre tu sobre diario.",
    lang: "es",
    dir: "ltr",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    background_color: "#060812",
    theme_color: "#060812",
    categories: ["games", "entertainment", "graphics"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Abrir sobre diario",
        short_name: "Sobre diario",
        description: "Descubre tu carta sorpresa de hoy",
        url: "/#sobre",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Forjar criatura",
        short_name: "Forjar",
        description: "Diseña una criatura nueva",
        url: "/#estudio",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
