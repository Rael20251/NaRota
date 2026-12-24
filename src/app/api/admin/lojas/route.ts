import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { bloqueioAdmin } from "@/lib/adminServidor";
import { lerCorpo, responderErro } from "@/lib/api";
import { regioes } from "@/lib/catalogo";
import { OFERTA_LOJA, ramoValido } from "@/lib/lojas";
import { mudarStatusLoja, salvarLoja } from "@/lib/lojasBanco";
import { db, normalizarTelefone } from "@/lib/repo";

const texto = (maximo: number) => z.string().trim().max(maximo).transform((t) => t || null);

const Dados = z.object({
  nome: z.string().trim().min(2).max(60),
  responsavel: texto(60),
  telefone: z.string().max(30),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email().max(120)]).transform((t) => t || null),
  ramo: z.string().refine(ramoValido),
  regioes: z.array(z.string().refine((r) => regioes.some((x) => x.slug === r))).min(1).max(OFERTA_LOJA.maxRegioes),
  endereco: texto(140),
  descricao: texto(240),
  oferta: texto(120),
  precoCentavos: z.number().int().min(100).max(1_000_000),
});

const Esquema = z.union([
  z.object({ acao: z.literal("salvar"), id: z.string().uuid().optional(), dados: Dados }),
  z.object({ acao: z.literal("status"), id: z.string().uuid(), status: z.enum(["ativa", "pausada", "encerrada"]) }),
]);

/** Lojas parceiras no /admin: criar, editar, ativar, pausar e encerrar. */
export async function POST(req: NextRequest) {
  const bloqueio = bloqueioAdmin(req);
  if (bloqueio) return bloqueio;
  const c = await lerCorpo(req, Esquema);
  if (c.erro) return NextResponse.json({ erro: "Confira os campos: nome, WhatsApp, ramo, regiões, e-mail e preço." }, { status: 400 });
  if (!db()) return NextResponse.json({ erro: "Demonstração: nada é salvo." }, { status: 503 });
  try {
    if (c.dados.acao === "status") {
      await mudarStatusLoja(c.dados.id, c.dados.status);
      return NextResponse.json({ ok: true });
    }
    const telefone = normalizarTelefone(c.dados.dados.telefone);
    if (!telefone) return NextResponse.json({ erro: "Confira o WhatsApp, com DDD." }, { status: 400 });
    const id = await salvarLoja({ ...c.dados.dados, telefone, regioes: [...new Set(c.dados.dados.regioes)] }, c.dados.id);
    return NextResponse.json({ id });
  } catch (e) {
    return responderErro("lojas do admin", e);
  }
}
