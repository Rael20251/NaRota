import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NaRota · Quem resolve aí na sua região",
    short_name: "NaRota",
    description: "Profissionais e oportunidades de trabalho perto de você, no DF e no Entorno.",
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    background_color: "#F5F7F0",
    theme_color: "#0E0F12",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
