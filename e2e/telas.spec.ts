import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const telas = ["/", "/buscar", "/profissional/p1", "/ofereco", "/pedir", "/contratar", "/procuro-trabalho", "/oportunidade/o1", "/entrar", "/meus", "/indicar", "/profissionais", "/destaque", "/servicos", "/servicos/eletricista", "/ajuda", "/admin", "/lojas", "/lojas/exemplo", "/parceiro/exemplo", "/admin?aba=lojas", "/admin/cartaz?o=teste", "/buscar?categoria=serralheiro&regiao=gama", "/pedir?categoria=eletricista&servico=Instalar+chuveiro", "/naoexiste", "/conta", "/buscar?q=diarista&regiao=gama"];

for (const tela of telas)
  test(`${tela}: cabe no celular, tem um título e passa na acessibilidade`, async ({ page }) => {
    await page.goto(tela);
    await expect(page.locator("h1")).toHaveCount(1);
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `sobra para o lado em ${width}px`).toBeLessThanOrEqual(0);
    }
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
