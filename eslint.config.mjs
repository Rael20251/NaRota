import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = [
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts", "test-results/**", "playwright-report/**"] },
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Rascunhos, favoritos e o que mais mora no navegador só pode ser lido depois que a página abre: é um efeito de propósito.
      "react-hooks/set-state-in-effect": "off",
      // Variáveis com _ na frente são descartadas de propósito (ex.: tirar um campo do objeto).
      "@typescript-eslint/no-unused-vars": ["warn", { varsIgnorePattern: "^_", argsIgnorePattern: "^_" }],
    },
  },
];

export default eslintConfig;
