import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
type Linha = Record<string, unknown>;
const tabelas: Record<string, Linha[]> = {};
function consulta(tabela: string) {
  const filtros: ((l: Linha) => boolean)[] = [];
  let patch: Linha | null = null;
  const q = {
    select: () => q,
    update: (p: Linha) => ((patch = p), q),
    eq: (c: string, v: unknown) => (filtros.push((l) => l[c] === v), q),
    in: (c: string, v: unknown[]) => (filtros.push((l) => v.includes(l[c])), q),
    lte: (c: string, v: string) => (filtros.push((l) => String(l[c]) <= v), q),
    gte: (c: string, v: string) => (filtros.push((l) => String(l[c]) >= v), q),
    or: () => (filtros.push((l) => l.avisado_dono_em == null || l.avisado_clicou_em == null), q),
    order: () => q,
    limit: () => q,
    then: (ok: (r: { data: Linha[]; error: null }) => void) => {
      const linhas = (tabelas[tabela] ?? []).filter((l) => filtros.every((f) => f(l)));
      if (patch) linhas.forEach((l) => Object.assign(l, patch));
      return ok({ data: linhas, error: null });
    },
  };
  return q;
}
vi.mock("@/lib/repo", () => ({ db: () => ({ from: consulta }) }));
const enviados: { email: string; caminho: string; chave: string; texto: string }[] = [];
let funciona = true;
vi.mock("@/lib/avisos", () => ({
  avisar: async (d: { email: string }, a: { caminho: string; chave: string; texto: string }) => (funciona && enviados.push({ email: d.email, ...a }), funciona),
}));
vi.mock("@/lib/avisar", () => ({ emailPublicoAtivo: () => true, urlDoSite: () => "https://exemplo.com" }));

const { enviarFechouPorEmail, MAX_FECHOU_POR_PESSOA } = await import("@/lib/fechouEmail");

const dia = (d: number) => new Date(Date.now() + d * 86400000).toISOString();
const pedido = (id: string, muda: Linha = {}): Linha => ({
  id, token_dono: `td-${id}`, token_clicou: `tc-${id}`, usuario_id: "cliente", telefone_clicou: null,
  estado_contratante: "aberto", estado_profissional: "aberto", avisado_dono_em: null, avisado_clicou_em: null, perguntar_em: dia(-1), criado_em: dia(-3),
  perfis: { usuario_id: "ana", titulo: "Faxina", categorias: { slug: "diarista" }, usuarios: { nome_publico: "Ana Lima", telefone: "5561900000001", ativo: true } },
  oportunidades: null, ...muda,
});

beforeEach(() => {
  enviados.length = 0;
  funciona = true;
  delete process.env.WHATSAPP_TOKEN;
  delete process.env.WHATSAPP_PHONE_NUMBER_ID;
  tabelas.usuarios = [
    { id: "ana", email: "ana@exemplo.com", avisos: true, ativo: true },
    { id: "cliente", email: "cliente@exemplo.com", avisos: true, ativo: true },
    { id: "calado", email: "calado@exemplo.com", avisos: false, ativo: true },
  ];
});

describe("Fechou? por e-mail", () => {
  it("pergunta aos dois lados, cada um com o seu link, e só uma vez", async () => {
    tabelas.pedidos_contato = [pedido("1")];
    await enviarFechouPorEmail();
    await enviarFechouPorEmail();
    expect(enviados.map((e) => [e.email, e.caminho])).toEqual([["ana@exemplo.com", "/f/td-1"], ["cliente@exemplo.com", "/f/tc-1"]]);
  });

  it("não pergunta a quem já respondeu nem a quem desligou os avisos, e tira esses da fila", async () => {
    tabelas.pedidos_contato = [pedido("1", { estado_profissional: "fechou", usuario_id: "calado" })];
    await enviarFechouPorEmail();
    expect(enviados).toHaveLength(0);
    expect(tabelas.pedidos_contato[0].avisado_dono_em).toBeTruthy();
    expect(tabelas.pedidos_contato[0].avisado_clicou_em).toBeTruthy();
  });

  it("no máximo 3 por pessoa por rodada; o resto fica para amanhã", async () => {
    tabelas.pedidos_contato = Array.from({ length: 5 }, (_, i) => pedido(String(i), { usuario_id: null }));
    await enviarFechouPorEmail();
    expect(enviados).toHaveLength(MAX_FECHOU_POR_PESSOA);
    expect(tabelas.pedidos_contato.filter((p) => !p.avisado_dono_em && String(p.perguntar_em) > dia(0))).toHaveLength(2);
  });

  it("e-mail que falhou continua na fila", async () => {
    funciona = false;
    tabelas.pedidos_contato = [pedido("1")];
    expect(await enviarFechouPorEmail()).toEqual({ enviados: 0, falhas: 2 });
    expect(tabelas.pedidos_contato[0].avisado_dono_em).toBeNull();
  });

  it("com o WhatsApp ligado, só vai e-mail para quem não tem número", async () => {
    process.env.WHATSAPP_TOKEN = "t";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "1";
    tabelas.pedidos_contato = [pedido("1")];
    await enviarFechouPorEmail();
    expect(enviados.map((e) => e.email)).toEqual(["cliente@exemplo.com"]);
    expect(tabelas.pedidos_contato[0].avisado_dono_em).toBeNull();
  });
});
