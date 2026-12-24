import { beforeEach, describe, expect, it, vi } from "vitest";
import { bancoFalso, limparBanco, tabelas } from "./bancoFalso";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/repo", () => ({ db: () => bancoFalso }));
const avisos: { para: string; chave: string; texto: string }[] = [];
vi.mock("@/lib/avisos", () => ({
  avisosAtivos: () => true,
  avisar: async () => true,
  avisarUsuario: async (para: string, a: { chave: string; texto: string }) => {
    avisos.push({ para, chave: a.chave, texto: a.texto });
    (tabelas.avisos_enviados ??= []).push({ chave: a.chave, enviado_em: new Date().toISOString() });
    return true;
  },
}));

const { renovarVaga, vencerVagas } = await import("@/lib/vagasVencidas");
const { entregarPedidosParados } = await import("@/lib/concierge");
const { vaiPerguntarSeCompareceu } = await import("@/lib/lembretes");
const { hojeBrasilia, somarDias } = await import("@/lib/dias");

const agora = new Date("2026-12-24T13:00:00Z");
const atras = (d: number) => new Date(agora.getTime() - d * 86400000).toISOString();
const hoje = hojeBrasilia(agora);

beforeEach(() => {
  limparBanco();
  avisos.length = 0;
});

describe("vagas que vencem", () => {
  const vaga = (id: string, x: Record<string, unknown>) => ({ id, titulo: id, contratante_id: "dono", status: "aberta", data_flexivel: false, data_inicio: null, data_fim: null, criado_em: atras(1), ...x });

  it("encerra a que já passou e deixa a de hoje e a que ainda está no meio", async () => {
    tabelas.oportunidades = [
      vaga("ontem", { data_inicio: somarDias(hoje, -1) }),
      vaga("hoje", { data_inicio: hoje }),
      vaga("no-meio", { data_inicio: somarDias(hoje, -3), data_fim: somarDias(hoje, 2) }),
      vaga("flexivel", { data_inicio: somarDias(hoje, -9), data_flexivel: true }),
    ];
    expect(await vencerVagas(agora)).toEqual({ encerradas: 1, perguntadas: 0 });
    expect(tabelas.oportunidades.filter((v) => v.status === "encerrada").map((v) => v.id)).toEqual(["ontem"]);
  });

  it("sem data: pergunta uma vez com 30 dias, encerra 7 dias depois", async () => {
    tabelas.oportunidades = [vaga("v", { criado_em: atras(31) })];
    expect(await vencerVagas(agora)).toEqual({ encerradas: 0, perguntadas: 1 });
    expect(await vencerVagas(agora)).toEqual({ encerradas: 0, perguntadas: 0 });
    tabelas.avisos_enviados[0].enviado_em = atras(8);
    expect(await vencerVagas(agora)).toEqual({ encerradas: 1, perguntadas: 0 });
  });

  it("renovar só vale para o dono, sem data e perto de vencer", async () => {
    tabelas.oportunidades = [vaga("velha", { criado_em: atras(31) }), vaga("nova", { criado_em: atras(3) })];
    expect(await renovarVaga("outra pessoa", "velha", agora)).toBe(false);
    expect(await renovarVaga("dono", "nova", agora)).toBe(false);
    expect(await renovarVaga("dono", "velha", agora)).toBe(true);
    expect(await vencerVagas(agora)).toEqual({ encerradas: 0, perguntadas: 0 });
  });
});

describe("pedido parado chega ao profissional aprovado", () => {
  const pedido = (id: string, x: Record<string, unknown> = {}) => ({
    id, usuario_id: "cliente", nome: "Bia", telefone: "5561900000009", criado_em: atras(5), atendido_em: null,
    categorias: { slug: "eletricista" }, regioes: { slug: "asa-sul" }, orcamento_envios: [], ...x,
  });
  beforeEach(() => {
    tabelas.vw_perfis = [{ id: "p1", status: "publicado", usuario_id: "prof", nome: "Carlos Souza", categoria: "eletricista", regioes: ["asa-sul", "gama"], pausado: false }];
  });

  it("entrega só o que combina, e avisa os dois lados", async () => {
    tabelas.pedidos_orcamento = [
      pedido("combina"),
      pedido("outra-cidade", { regioes: { slug: "ceilandia" } }),
      pedido("outra-profissao", { categorias: { slug: "pintor" } }),
      pedido("ja-atendido", { atendido_em: atras(1) }),
      pedido("do-proprio", { usuario_id: "prof" }),
      pedido("antigo", { criado_em: atras(20) }),
      pedido("ja-tem-alguem-ha-dias", { orcamento_envios: [{ perfil_id: "p9" }] }),
      pedido("lotado", { criado_em: atras(1), orcamento_envios: [{ perfil_id: "a" }, { perfil_id: "b" }, { perfil_id: "c" }] }),
    ];
    expect(await entregarPedidosParados("p1", agora.getTime())).toBe(1);
    expect(tabelas.orcamento_envios).toMatchObject([{ orcamento_id: "combina", perfil_id: "p1", pedido_id: "pedidos_contato-1" }]);
    expect(tabelas.pedidos_contato).toMatchObject([{ perfil_id: "p1", telefone_clicou: "5561900000009" }]);
    expect(avisos.map((a) => a.para)).toEqual(["cliente", "prof"]);
  });

  it("anúncio em pausa não recebe nada", async () => {
    tabelas.vw_perfis[0].pausado = true;
    tabelas.pedidos_orcamento = [pedido("x")];
    expect(await entregarPedidosParados("p1", agora.getTime())).toBe(0);
  });
});

it("'compareceu?' na vaga só vai para quem fechou", () => {
  const e = (perfil_id: string | null, estado_contratante: string, estado_profissional = "aberto") => vaiPerguntarSeCompareceu({ perfil_id, estado_contratante, estado_profissional });
  expect(e(null, "aberto")).toBe(false);
  expect(e(null, "fechou")).toBe(true);
  expect(e(null, "aberto", "fechou")).toBe(true);
  expect(e("p1", "aberto")).toBe(true);
  expect(e("p1", "nao_fechou", "fechou")).toBe(false);
});
