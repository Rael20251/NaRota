import { beforeEach, describe, expect, it, vi } from "vitest";
import { bancoFalso, limparBanco, tabelas } from "./bancoFalso";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/repo", () => ({ db: () => bancoFalso, ErroCodigo: class extends Error {} }));
const avisos: { para: string; assunto: string; texto: string; caminho?: string }[] = [];
vi.mock("@/lib/avisos", () => ({ avisarUsuario: async (para: string, a: { assunto: string; texto: string; caminho?: string }) => (avisos.push({ para, ...a }), true) }));

const { recadosDe, recusarComMotivo } = await import("@/lib/moderacao");

beforeEach(() => {
  limparBanco();
  avisos.length = 0;
  tabelas.perfis = [{ id: "p1", dono: "ana", titulo: "Faxina" }];
  tabelas.oportunidades = [{ id: "v1", dono: "bia", titulo: "Diária sábado" }];
});

describe("recusar com motivo", () => {
  it("pedir ajuste: guarda o recado e leva direto para a correção", async () => {
    await recusarComMotivo("perfil", "p1", "Tire o telefone do texto.", true);
    expect(await recadosDe(bancoFalso as never, "perfil_id", ["p1"])).toEqual(new Map([["p1", { motivo: "Tire o telefone do texto.", podeCorrigir: true }]]));
    expect(avisos).toMatchObject([{ para: "ana", caminho: "/ofereco?editar=1" }]);
    expect(avisos[0].texto).toContain("Tire o telefone do texto.");
  });

  it("recusar de vez não convida a corrigir", async () => {
    await recusarComMotivo("vaga", "v1", "Pede dinheiro adiantado.", false);
    expect(avisos).toMatchObject([{ para: "bia", caminho: "/conta", assunto: "não foi possível publicar" }]);
    expect(avisos[0].texto).not.toContain("corrija");
  });
});
