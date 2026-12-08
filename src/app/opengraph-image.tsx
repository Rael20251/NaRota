import { ImageResponse } from "next/og";
import { CORES, colunasNome } from "@/lib/letreiro";

export const alt = "NaRota · Quem resolve aí na sua região";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Imagem que aparece quando o link do NaRota é compartilhado no WhatsApp e redes.
export default function Imagem() {
  const cols = colunasNome();
  const W = cols.length + 4;
  const passo = 15; // px por ponto
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: CORES.caixa, color: "white" }}>
        <svg width={W * passo} height={11 * passo} viewBox={`0 0 ${W} 11`}>
          <rect x=".2" y=".2" width={W - 0.4} height="10.6" rx="1.45" fill="none" stroke={CORES.bordaEscuro} strokeWidth=".16" />
          {cols.map((c, x) => c.bits.map((b, y) => <circle key={`${x}-${y}`} cx={x + 2.5} cy={y + 2.5} r=".37" fill={b ? c.cor : CORES.apagado} />))}
        </svg>
        <div style={{ display: "flex", marginTop: 48, fontSize: 56, fontWeight: 800, lineHeight: 1.1 }}>
          Quem resolve aí&nbsp;<span style={{ color: CORES.limao }}>na sua região.</span>
        </div>
        <div style={{ display: "flex", marginTop: 24, fontSize: 32, color: "rgba(255,255,255,0.7)" }}>
          Profissionais e vagas no DF e no Entorno. Chame no WhatsApp, sem taxa.
        </div>
      </div>
    ),
    size,
  );
}
