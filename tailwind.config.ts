import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        grafite: { DEFAULT: "#0E0F12", 800: "#1A1C21", 700: "#2A2D33" },
        limao: { DEFAULT: "#C6F432", escuro: "#7FA300" },
        fundo: "#F5F7F0",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
