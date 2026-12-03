import "server-only";
import { db } from "./repo";

/** Uma linha do quadro "De onde vêm": chegadas, pessoas novas, contas e anúncios por origem. */
export type LinhaOrigem = {
  origem: string;
  acessos: number;
  acessos7d: number;
  pessoas: number;
  pessoas7d: number;
  contas: number;
  contas7d: number;
  anuncios: number;
};

/** Nome amigável das origens automáticas; etiquetas próprias (ex.: cartaz-loja-x) aparecem como foram escritas. */
const NOMES: Record<string, string> = {
  "qr-motorista": "QR dos motoristas",
  direto: "Direto (digitou o endereço, app de mensagem ou sem informação)",
  google: "Google",
  bing: "Bing",
  instagram: "Instagram",
  facebook: "Facebook",
  whatsapp: "WhatsApp",
  tiktok: "TikTok",
  youtube: "YouTube",
  "x-twitter": "X (Twitter)",
  linkedin: "LinkedIn",
  kwai: "Kwai",
};

export function nomeOrigem(origem: string) {
  if (NOMES[origem]) return NOMES[origem];
  if (origem.startsWith("site-")) return `Site: ${origem.slice(5).replace(/-/g, ".")}`;
  return origem;
}

/** null = banco sem a migração 20261213 (o quadro some e o resto do /admin segue). */
export async function dadosOrigens(): Promise<LinhaOrigem[] | null> {
  const s = db();
  if (!s) return null;
  const { data, error } = await s.rpc("origens_resumo");
  if (error) {
    console.error("[origens]", error.message);
    return null;
  }
  const n = (v: unknown) => Number(v ?? 0);
  return ((data ?? []) as Record<string, unknown>[]).map((l) => ({
    origem: String(l.origem),
    acessos: n(l.acessos),
    acessos7d: n(l.acessos_7d),
    pessoas: n(l.pessoas),
    pessoas7d: n(l.pessoas_7d),
    contas: n(l.contas),
    contas7d: n(l.contas_7d),
    anuncios: n(l.anuncios),
  }));
}

export const origensDemonstracao: LinhaOrigem[] = [
  { origem: "qr-motorista", acessos: 120, acessos7d: 34, pessoas: 96, pessoas7d: 28, contas: 14, contas7d: 5, anuncios: 4 },
  { origem: "instagram", acessos: 80, acessos7d: 22, pessoas: 70, pessoas7d: 19, contas: 6, contas7d: 2, anuncios: 2 },
  { origem: "cartaz-loja-aguas-claras", acessos: 25, acessos7d: 9, pessoas: 24, pessoas7d: 9, contas: 3, contas7d: 1, anuncios: 2 },
  { origem: "google", acessos: 18, acessos7d: 6, pessoas: 18, pessoas7d: 6, contas: 1, contas7d: 0, anuncios: 0 },
  { origem: "direto", acessos: 0, acessos7d: 0, pessoas: 0, pessoas7d: 0, contas: 4, contas7d: 1, anuncios: 1 },
];
