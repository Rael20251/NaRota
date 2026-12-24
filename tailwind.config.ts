import type { Config } from "tailwindcss";

export default {
  // hover: só vale em aparelhos com mouse; no toque não fica "preso" depois de tocar.
  future: { hoverOnlyWhenSupported: true },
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
        zap: "#15803D",
      },
      fontFamily: {
        sans: ["var(--fonte-texto)", "Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
        titulo: ["var(--fonte-titulo)", "var(--fonte-texto)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        // Dois níveis só: o que é tocável flutua um pouco; o resto fica no chão.
        leve: "0 0 0 1px rgba(20,30,0,.05), 0 1px 2px rgba(20,30,0,.04), 0 6px 18px -10px rgba(20,30,0,.18)",
        flutua: "0 2px 4px rgba(20,30,0,.05), 0 14px 30px -14px rgba(20,30,0,.28)",
      },
      transitionTimingFunction: { mola: "cubic-bezier(.34,1.56,.64,1)" },
      keyframes: {
        brilho: { to: { backgroundPosition: "-200% 0" } },
        pulo: { "0%": { transform: "scale(1)" }, "40%": { transform: "scale(1.25)" }, "100%": { transform: "scale(1)" } },
        sobe: { from: { transform: "translateY(100%)" }, to: { transform: "translateY(0)" } },
        // Entrada suave: sobe 8px e aparece. Usada em listas com atraso escalonado (--i).
        entra: { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        esmaece: { from: { opacity: "0" }, to: { opacity: "1" } },
        // Traço do "check" de sucesso sendo desenhado.
        traco: { from: { strokeDashoffset: "48" }, to: { strokeDashoffset: "0" } },
        // Tremidinha de erro.
        treme: { "0%,100%": { transform: "translateX(0)" }, "20%,60%": { transform: "translateX(-5px)" }, "40%,80%": { transform: "translateX(5px)" } },
      },
      animation: {
        brilho: "brilho 1.4s linear infinite",
        pulo: "pulo .45s cubic-bezier(.34,1.56,.64,1)",
        sobe: "sobe .28s cubic-bezier(.2,.9,.3,1)",
        entra: "entra .45s cubic-bezier(.2,.9,.3,1) both",
        esmaece: "esmaece .2s ease-out both",
        traco: "traco .5s .15s cubic-bezier(.65,0,.35,1) both",
        treme: "treme .4s cubic-bezier(.36,.07,.19,.97)",
      },
    },
  },
  plugins: [],
} satisfies Config;
