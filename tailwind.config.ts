import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        grafite: { DEFAULT: "#0E0F12", 800: "#1A1C21", 700: "#2A2D33" },
        // Limão é a cor da marca: só em botões principais e detalhes. Para texto sobre branco, "verde".
        limao: { DEFAULT: "#C6F432", escuro: "#7FA300", claro: "#F1FBD3" },
        verde: "#4E6B00",
        fundo: "#FFFFFF",
        nevoa: "#F6F8F1",
        linha: "#ECEFE6",
        zap: "#1FAF5A",
      },
      fontFamily: {
        sans: ["var(--fonte-texto)", "Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
        titulo: ["var(--fonte-titulo)", "var(--fonte-texto)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        // Dois níveis só: o que é tocável flutua um pouco; o resto fica no chão.
        leve: "0 1px 2px rgba(20,30,0,.04), 0 6px 18px -10px rgba(20,30,0,.18)",
        flutua: "0 2px 4px rgba(20,30,0,.05), 0 14px 30px -14px rgba(20,30,0,.28)",
      },
      transitionTimingFunction: { mola: "cubic-bezier(.34,1.56,.64,1)" },
      keyframes: {
        brilho: { to: { backgroundPosition: "-200% 0" } },
        pulo: { "0%": { transform: "scale(1)" }, "40%": { transform: "scale(1.25)" }, "100%": { transform: "scale(1)" } },
        sobe: { from: { transform: "translateY(100%)" }, to: { transform: "translateY(0)" } },
      },
      animation: {
        brilho: "brilho 1.4s linear infinite",
        pulo: "pulo .45s cubic-bezier(.34,1.56,.64,1)",
        sobe: "sobe .28s cubic-bezier(.2,.9,.3,1)",
      },
    },
  },
  plugins: [],
} satisfies Config;
