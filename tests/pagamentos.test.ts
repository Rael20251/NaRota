import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { assinaturaValida, dataMP, ehProduto, planos } from "@/lib/pagamentos";

const segredo = "segredo-de-teste";
function assinar(id: string, requestId: string, ts: string) {
  const v1 = createHmac("sha256", segredo).update(`id:${id};request-id:${requestId};ts:${ts};`).digest("hex");
  return `ts=${ts},v1=${v1}`;
}

describe("pagamentos Pix", () => {
  it("mantém os preços e prazos atuais", () => {
    expect(planos.perfil_7d).toMatchObject({ valorCentavos: 490, dias: 7 });
    expect(planos.perfil_30d).toMatchObject({ valorCentavos: 1490, dias: 30 });
    expect(planos.vaga).toMatchObject({ valorCentavos: 1990, dias: 15 });
    expect(ehProduto("vaga")).toBe(true);
    expect(ehProduto("perfil_1d")).toBe(false);
  });

  it("aceita só notificação assinada com o segredo", () => {
    const assinatura = assinar("123456", "req-1", "1764400000");
    expect(assinaturaValida({ assinatura, requestId: "req-1", dataId: "123456", segredo })).toBe(true);
    expect(assinaturaValida({ assinatura, requestId: "req-2", dataId: "123456", segredo })).toBe(false);
    expect(assinaturaValida({ assinatura, requestId: "req-1", dataId: "999", segredo })).toBe(false);
    expect(assinaturaValida({ assinatura, requestId: "req-1", dataId: "123456", segredo: "outro" })).toBe(false);
    expect(assinaturaValida({ assinatura: null, requestId: "req-1", dataId: "123456", segredo })).toBe(false);
    expect(assinaturaValida({ assinatura: "ts=1", requestId: "req-1", dataId: "123456", segredo })).toBe(false);
  });

  it("escreve a validade do Pix no horário de Brasília", () => {
    expect(dataMP(new Date("2026-12-01T15:00:00.000Z"))).toBe("2026-12-01T12:00:00.000-03:00");
  });
});
