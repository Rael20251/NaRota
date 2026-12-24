import { defineConfig } from "@playwright/test";

/**
 * Testes dos caminhos principais num navegador de verdade, em tamanho de celular.
 * Rodam no modo demonstração (sem banco), em cima do site já compilado: npm run build && npm run e2e
 */
const porta = 3460;

export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${porta}`,
    viewport: { width: 360, height: 780 },
    isMobile: true,
    hasTouch: true,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    reducedMotion: "reduce",
    launchOptions: { executablePath: process.env.CHROMIUM || undefined },
  },
  webServer: { command: `npx next start -p ${porta}`, url: `http://localhost:${porta}/api/saude`, reuseExistingServer: false, ignoreHTTPSErrors: true },
});
