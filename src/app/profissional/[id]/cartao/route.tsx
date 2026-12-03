import { readFile } from "node:fs/promises";
import { join } from "node:path";
import QRCode from "qrcode";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { faixaPreco, mediaNotas, nomeCategoria, nomeRegiao } from "@/lib/dados";
import { obterPerfil } from "@/lib/repo";
import { SITE_URL } from "@/lib/site";
import { CORES, colunasNome } from "@/lib/letreiro";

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
  const VERDE = "#4E6B00";
  // Dois temas com o mesmo desenho: claro (padrão) e escuro (?tema=escuro).
  const escuro = req.nextUrl.searchParams.get("tema") === "escuro";
  const T = escuro
    ? {
        texto: "white", fundo: GRAFITE, brilho: "rgba(198,244,50,0.28)", brilho2: "rgba(59,214,160,0.14)", rota: LIMAO, rotaOp: "0.3",
        marca: LIMAO, seloFundo: LIMAO, seloTexto: GRAFITE, cartao: "#1A1C21", borda: "1px solid rgba(255,255,255,0.08)", sombra: "0 30px 80px rgba(0,0,0,0.45)",
        chipFundo: "rgba(198,244,50,0.14)", chipTexto: LIMAO, suave: "rgba(255,255,255,0.62)", icone: LIMAO,
        qrFundo: LIMAO, qrTitulo: GRAFITE, qrDestaque: VERDE, qrSuave: "rgba(14,15,18,0.7)",
      }
    : {
        texto: GRAFITE, fundo: "#F6F8F1", brilho: "rgba(198,244,50,0.55)", brilho2: "rgba(59,214,160,0.18)", rota: "#7FA300", rotaOp: "0.35",
        marca: VERDE, seloFundo: GRAFITE, seloTexto: LIMAO, cartao: "white", borda: "1px solid rgba(14,15,18,0)", sombra: "0 30px 80px rgba(14,15,18,0.10)",
        chipFundo: "#F1FBD3", chipTexto: VERDE, suave: "rgba(14,15,18,0.6)", icone: VERDE,
        qrFundo: GRAFITE, qrTitulo: "white", qrDestaque: LIMAO, qrSuave: "rgba(255,255,255,0.65)",
      };
  const fotoL = post ? 330 : 820;
  const fotoA = post ? 400 : foto ? 640 : 480;
  const tamQr = post ? 230 : 280;
  const avaliacao = media ? `${media.toFixed(1).replace(".", ",")} · ${p.avaliacoes.length} ${p.avaliacoes.length === 1 ? "avaliação" : "avaliações"}` : null;

  const imagem = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          fontFamily: "Inter",
          color: T.texto,
          padding: post ? 64 : 80,
          backgroundColor: T.fundo,
          backgroundImage: `radial-gradient(circle at 92% 6%, ${T.brilho}, rgba(198,244,50,0) 38%), radial-gradient(circle at 4% 62%, ${T.brilho2}, rgba(59,214,160,0) 34%)`,
        }}
      >
        {/* A "rota" pontilhada da marca, ao fundo */}
        <svg width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`} style={{ position: "absolute", left: 0, top: 0 }}>
          <path
            d={`M -40 ${altura * 0.9} C ${largura * 0.3} ${altura * 0.9}, ${largura * 0.15} ${altura * 0.55}, ${largura * 0.55} ${altura * 0.5} S ${largura * 0.9} ${altura * 0.12}, ${largura + 40} ${altura * 0.1}`}
            fill="none"
            stroke={T.rota}
            strokeOpacity={T.rotaOp}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray="1 34"
          />
        </svg>

        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {/* Logo: o letreiro de pontos com NAROTA aceso */}
          <svg width={39 * 6.4} height={11 * 6.4} viewBox="0 0 39 11">
            <rect width="39" height="11" rx="1.6" fill={CORES.caixa} />
            <rect x=".2" y=".2" width="38.6" height="10.6" rx="1.45" fill="none" stroke={CORES.bordaEscuro} strokeWidth=".16" />
            {colunasNome().map((c, x) => c.bits.map((b, y) => <circle key={`${x}-${y}`} cx={x + 2.5} cy={y + 2.5} r=".37" fill={b ? c.cor : CORES.apagado} />))}
          </svg>
          {p.fundador && (
            <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10, background: T.seloFundo, color: T.seloTexto, borderRadius: 999, padding: "12px 26px", fontSize: 28, fontFamily: "Jakarta" }}>
              <svg width="26" height="26" viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill={T.seloTexto} /></svg>
              Fundador da região
            </span>
          )}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: post ? "row" : "column",
            alignItems: post ? "center" : "stretch",
            gap: post ? 44 : 40,
            background: T.cartao,
            border: T.borda,
            borderRadius: 56,
            padding: post ? 40 : 48,
            boxShadow: T.sombra,
          }}
        >
          {foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={foto} alt="" width={fotoL} height={fotoA} style={{ width: fotoL, height: fotoA, borderRadius: 40, objectFit: "cover" }} />
          ) : (
            <div style={{ width: fotoL, height: fotoA, borderRadius: 40, background: T.chipFundo, color: T.chipTexto, display: "flex", alignItems: "center", justifyContent: "center", fontSize: post ? 130 : 220, fontFamily: "Jakarta", letterSpacing: -6 }}>
              {iniciais}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", ...(post ? { flex: 1 } : {}) }}>
            <span style={{ display: "flex", background: T.chipFundo, color: T.chipTexto, borderRadius: 999, padding: "10px 24px", fontSize: post ? 26 : 30, fontFamily: "Jakarta" }}>
              {nomeCategoria(p.categoria)}
            </span>
            <span style={{ fontSize: post ? 68 : 92, fontFamily: "Jakarta", letterSpacing: -3, lineHeight: 1.05, marginTop: 20 }}>{p.nome}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 10, fontSize: post ? 28 : 34, color: T.suave, marginTop: 18 }}>
              <svg width={post ? 26 : 32} height={post ? 26 : 32} viewBox="0 0 24 24" fill="none" stroke={T.icone} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" />
                <circle cx="12" cy="9.5" r="2.5" />
              </svg>
              {cidades}
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 10, fontSize: post ? 28 : 34, marginTop: 12 }}>
              {avaliacao && (
                <svg width={post ? 26 : 32} height={post ? 26 : 32} viewBox="0 0 24 24">
                  <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="#F5B301" />
                </svg>
              )}
              {avaliacao ?? faixaPreco(p)}
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: post ? 36 : 44, background: T.qrFundo, borderRadius: 56, padding: post ? 32 : 40 }}>
          <div style={{ display: "flex", background: "white", borderRadius: 32, padding: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="" width={tamQr} height={tamQr} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <span style={{ fontSize: post ? 50 : 58, fontFamily: "Jakarta", letterSpacing: -2, lineHeight: 1.05, color: T.qrTitulo }}>Me chame pelo</span>
            <span style={{ fontSize: post ? 50 : 58, fontFamily: "Jakarta", letterSpacing: -2, lineHeight: 1.05, color: T.qrDestaque }}>NaRota</span>
            <span style={{ fontSize: post ? 24 : 28, color: T.qrSuave, marginTop: 16, lineHeight: 1.35 }}>Aponte a câmera e fale comigo no WhatsApp. Sem taxa.</span>
          </div>
        </div>
      </div>
    ),
    { width: largura, height: altura, fonts },
  );
  const nome = `narota-${p.nome.split(/\s+/)[0].normalize("NFD").replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || "cartao"}-${post ? "post" : "status"}${escuro ? "-escuro" : ""}.png`;
  imagem.headers.set("Content-Disposition", `${req.nextUrl.searchParams.get("baixar") ? "attachment" : "inline"}; filename="${nome}"`);
  imagem.headers.set("Cache-Control", "public, max-age=600");
  return imagem;
}
