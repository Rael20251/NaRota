import { readFile } from "node:fs/promises";
import { join } from "node:path";
import QRCode from "qrcode";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { faixaPreco, mediaNotas, nomeCategoria, nomeRegiao } from "@/lib/dados";
import { obterPerfil } from "@/lib/repo";
import { SITE_URL } from "@/lib/site";

/**
 * Kit do profissional: cartão em PNG para postar no status do WhatsApp ou no Instagram.
 * Foto (ou iniciais), profissão, cidades, nota, QR do perfil e "Me chame pelo NaRota".
 * ?formato=status (1080×1920, padrão) ou ?formato=post (1080×1350).
 */
const LIMAO = "#C6F432";
const GRAFITE = "#0E0F12";

// Fontes da marca em TTF fixo (o gerador de imagem não lê WOFF2 nem fonte variável). Ficam em src/app/fontes.
const fontes = Promise.all([
  readFile(join(process.cwd(), "src/app/fontes/plus-jakarta-sans-800.ttf")),
  readFile(join(process.cwd(), "src/app/fontes/inter-500.ttf")),
]).then(([titulo, texto]) => [
  { name: "Jakarta", data: titulo, weight: 800 as const, style: "normal" as const },
  { name: "Inter", data: texto, weight: 500 as const, style: "normal" as const },
]);

/** Baixa a 1ª foto e devolve como data URL, só JPEG ou PNG (o gerador não lê WebP). Falhou? Usa as iniciais. */
async function fotoComoDataUrl(url: string | undefined, origem: string): Promise<string | null> {
  if (!url) return null;
  const alvo = url.startsWith("/") ? `${origem}${url}` : url;
  const permitido = alvo.startsWith(origem) || (process.env.NEXT_PUBLIC_SUPABASE_URL && alvo.startsWith(process.env.NEXT_PUBLIC_SUPABASE_URL));
  if (!permitido) return null;
  try {
    const r = await fetch(alvo, { signal: AbortSignal.timeout(4000) });
    if (!r.ok) return null;
    const b = new Uint8Array(await r.arrayBuffer());
    if (b.length > 4_000_000) return null;
    const tipo = b[0] === 0xff && b[1] === 0xd8 ? "image/jpeg" : b[0] === 0x89 && b[1] === 0x50 ? "image/png" : null;
    if (!tipo) return null;
    return `data:${tipo};base64,${Buffer.from(b).toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const p = await obterPerfil((await params).id);
  if (!p) return new Response("Perfil não encontrado.", { status: 404 });
  const post = req.nextUrl.searchParams.get("formato") === "post";
  const largura = 1080;
  const altura = post ? 1350 : 1920;
  const link = `${SITE_URL}/profissional/${p.id}`;
  const [qr, foto, fonts] = await Promise.all([
    QRCode.toDataURL(link, { width: 520, margin: 1, errorCorrectionLevel: "M", color: { dark: GRAFITE, light: "#FFFFFF" } }),
    fotoComoDataUrl(p.fotos?.[0], req.nextUrl.origin),
    fontes.catch(() => undefined),
  ]);
  const media = mediaNotas(p);
  const iniciais = p.nome.split(/\s+/).slice(0, 2).map((s) => s[0]).join("").toUpperCase();
  const cidades = p.regioes.slice(0, 3).map(nomeRegiao).join(" · ") + (p.regioes.length > 3 ? ` e mais ${p.regioes.length - 3}` : "");
  const tamFoto = post ? 300 : 420;
  const tamQr = post ? 300 : 400;

  const imagem = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: GRAFITE, color: "white", fontFamily: "Inter", padding: post ? 72 : 90, justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="64" height="64" viewBox="0 0 64 64">
            <path d="M32 8c10 0 18 8 18 18 0 12-14 23-18 28-4-5-18-16-18-28 0-10 8-18 18-18Z" fill={LIMAO} />
            <circle cx="32" cy="26" r="7" fill={GRAFITE} />
          </svg>
          <span style={{ fontSize: 48, fontFamily: "Jakarta" }}>NaRota</span>
          {p.fundador && (
            <span style={{ marginLeft: "auto", background: LIMAO, color: GRAFITE, borderRadius: 999, padding: "10px 26px", fontSize: 30, fontFamily: "Jakarta" }}>Fundador</span>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: post ? "row" : "column", alignItems: post ? "center" : "flex-start", gap: post ? 48 : 40 }}>
          {foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={foto} alt="" width={tamFoto} height={tamFoto} style={{ width: tamFoto, height: tamFoto, borderRadius: 64, objectFit: "cover" }} />
          ) : (
            <div style={{ width: tamFoto, height: tamFoto, borderRadius: 64, background: LIMAO, color: GRAFITE, display: "flex", alignItems: "center", justifyContent: "center", fontSize: tamFoto / 2.6, fontFamily: "Jakarta" }}>
              {iniciais}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", ...(post ? { flex: 1 } : {}) }}>
            <span style={{ fontSize: post ? 40 : 46, color: LIMAO, fontFamily: "Jakarta" }}>{nomeCategoria(p.categoria)}</span>
            <span style={{ fontSize: post ? 76 : 96, fontFamily: "Jakarta", lineHeight: 1.05, marginTop: 8 }}>{p.nome}</span>
            <span style={{ fontSize: post ? 32 : 38, color: "rgba(255,255,255,0.7)", marginTop: 18 }}>{cidades}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 12, fontSize: post ? 32 : 38, marginTop: 14 }}>
              {media && (
                <svg width={post ? 30 : 36} height={post ? 30 : 36} viewBox="0 0 24 24">
                  <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="#F5B301" />
                </svg>
              )}
              {media ? `${media.toFixed(1).replace(".", ",")} · ${p.avaliacoes.length} ${p.avaliacoes.length === 1 ? "avaliação" : "avaliações"}` : faixaPreco(p)}
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 48 }}>
          <div style={{ display: "flex", background: "white", borderRadius: 36, padding: 20 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="" width={tamQr} height={tamQr} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <span style={{ fontSize: post ? 56 : 64, fontFamily: "Jakarta", lineHeight: 1.05 }}>Me chame pelo</span>
            <span style={{ fontSize: post ? 56 : 64, fontFamily: "Jakarta", lineHeight: 1.05, color: LIMAO }}>NaRota</span>
            <span style={{ fontSize: post ? 28 : 32, color: "rgba(255,255,255,0.7)", marginTop: 18 }}>Aponte a câmera e fale comigo no WhatsApp. Sem taxa.</span>
          </div>
        </div>
      </div>
    ),
    { width: largura, height: altura, fonts },
  );
  const nome = `narota-${p.nome.split(/\s+/)[0].normalize("NFD").replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || "cartao"}-${post ? "post" : "status"}.png`;
  imagem.headers.set("Content-Disposition", `${req.nextUrl.searchParams.get("baixar") ? "attachment" : "inline"}; filename="${nome}"`);
  imagem.headers.set("Cache-Control", "public, max-age=600");
  return imagem;
}
