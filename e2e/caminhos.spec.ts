import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  // Qualquer erro de JavaScript na página derruba o teste.
  page.on("pageerror", (e) => {
    throw e;
  });
});

test("cliente: busca, abre o perfil e chama no WhatsApp", async ({ page, context }) => {
  await context.route("https://wa.me/**", (r) => r.fulfill({ body: "WhatsApp" }));
  await page.goto("/");
  await page.getByRole("searchbox").or(page.locator("#busca-q")).first().fill("diarista");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page).toHaveURL(/\/buscar\?q=diarista/);
  await page.locator("main a[href^='/profissional/']").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const [conversa] = await Promise.all([context.waitForEvent("page"), page.getByRole("button", { name: /^Chamar/ }).last().click()]);
  await conversa.waitForURL(/wa\.me\/55\d{10,11}\?text=/);
  await expect(page.getByText("Contato registrado").first()).toBeVisible();
});

test("cliente: filtra por cidade e, sem resultado, é levado a pedir orçamento", async ({ page }) => {
  await page.goto("/buscar?categoria=costura");
  await page.getByRole("button", { name: "Cidade", exact: true }).click();
  await page.getByPlaceholder("Procurar cidade…").fill("plan");
  await page.getByRole("dialog").getByRole("button", { name: "Planaltina (DF)" }).click();
  await expect(page).toHaveURL(/regiao=planaltina/);
  await page.getByRole("link", { name: "Pedir orçamentos" }).click();
  await expect(page).toHaveURL(/\/pedir\?categoria=costura&regiao=planaltina/);
});

test("cliente: pede orçamento e recebe a confirmação", async ({ page }) => {
  await page.goto("/pedir?categoria=diarista&regiao=aguas-claras");
  const enviar = page.getByRole("button", { name: "Pedir orçamentos" });
  await expect(enviar).toBeDisabled();
  await expect(page.getByText(/^Falta: /)).toContainText("WhatsApp com DDD");
  await page.getByLabel("Conte o que precisa").fill("Faxina completa num apartamento de 2 quartos.");
  await page.getByLabel("Seu nome").fill("Teste");
  await page.getByLabel("Seu WhatsApp").fill("(61) 90000-0000");
  await page.getByRole("checkbox").check();
  await enviar.click();
  await expect(page.getByRole("heading", { name: /Pedido enviado|Recebemos seu pedido/ })).toBeVisible();
});

test("profissional: cria o anúncio do começo ao fim", async ({ page }) => {
  await page.goto("/ofereco");
  await page.getByRole("button", { name: /Ofereço meus serviços/ }).click();
  await page.getByLabel("Digite sua profissão").fill("pintor");
  await page.getByRole("button", { name: /Pintor/ }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: /Águas Claras/ }).first().click();
  await page.getByRole("button", { name: "Todos os dias" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel(/Nome que aparece/).fill("Teste S.");
  await page.getByLabel(/WhatsApp com DDD/).fill("(61) 90000-0000");
  await page.getByLabel(/Tenho 18 anos/).check();
  await page.getByLabel(/Li e aceito os/).check();
  await page.getByRole("button", { name: "Publicar meu perfil" }).click();
  await expect(page.getByRole("button", { name: "Publicar meu perfil" })).toBeHidden();
  await expect(page.locator("main [role=alert]")).toHaveCount(0);
});

test("contratante: publica uma vaga", async ({ page }) => {
  await page.goto("/contratar");
  await page.getByLabel("Quem está contratando").fill("Teste");
  await page.getByLabel("O que você precisa").fill("Garçom para festa");
  await page.getByLabel("Área").selectOption({ index: 1 });
  await page.getByLabel("Cidade").selectOption("asa-sul");
  await page.getByLabel(/Data flexível/).check();
  await page.getByLabel(/Horário a combinar/).check();
  await page.getByLabel("Descrição").fill("Servir 40 convidados.");
  await page.getByLabel("Seu WhatsApp").fill("(61) 90000-0000");
  await page.getByLabel(/Aceito os/).check();
  await page.getByRole("button", { name: "Publicar de graça" }).click();
  await expect(page.getByRole("heading", { name: "Oportunidade enviada!" })).toBeVisible();
});

test("admin: pede ajuste com um motivo pronto", async ({ page }) => {
  await page.goto("/admin");
  await page.getByRole("button", { name: "Recusar", exact: true }).first().click();
  await expect(page.getByRole("button", { name: "Enviar pedido de ajuste" })).toBeVisible();
  await page.getByRole("button", { name: /Conte melhor/ }).click();
  await expect(page.getByLabel(/Recado para a pessoa/)).toHaveValue(/Conte melhor/);
  await page.getByRole("button", { name: "Enviar pedido de ajuste" }).click();
  await expect(page.getByRole("button", { name: "Enviar pedido de ajuste" })).toBeHidden();
});

test("busca: entende cidade e erro de digitação", async ({ page }) => {
  await page.goto("/");
  await page.locator("#busca-q").fill("diaristta na asa sul");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page).toHaveURL(/\/buscar\?regiao=asa-sul&q=diaristta/);
  await expect(page.getByText("Procurando por diarista.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Asa Sul" })).toBeVisible();
  await expect(page.locator("main a[href^='/profissional/']").first()).toBeVisible();
});

/** Abre a etapa "Onde" do cadastro como quem está no 4G com a internet mostrando São Paulo. */
async function abrirOnde(page: import("@playwright/test").Page) {
  await page.setExtraHTTPHeaders({ "x-vercel-ip-country": "BR", "x-vercel-ip-country-region": "SP" });
  await page.goto("/ofereco?categoria=diarista");
  await page.getByRole("button", { name: "Continuar" }).click();
}

test("profissional: a localização marca a cidade", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: -15.8351, longitude: -48.0386, accuracy: 20 });
  await abrirOnde(page);
  await page.getByRole("button", { name: "Usar minha localização" }).click();
  await expect(page.getByText(/Marcamos Águas Claras/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Tirar Águas Claras" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuar" })).toBeEnabled();
});

test("profissional: sem permitir a localização, escolhe a cidade na lista", async ({ page }) => {
  await abrirOnde(page);
  await page.getByRole("button", { name: "Usar minha localização" }).click();
  await expect(page.getByText(/escolha a sua cidade na lista/i)).toBeVisible();
  await page.getByRole("button", { name: "Asa Sul" }).first().click();
  await expect(page.getByRole("button", { name: "Continuar" })).toBeEnabled();
});
