import { ImageResponse } from "next/og";
import { CORES, colunasIcone } from "@/lib/letreiro";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Ícone para "Adicionar à tela de início" no iPhone (o SVG não é aceito lá): o N aceso do letreiro.
export default function IconeApple() {
  const n = colunasIcone();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: CORES.caixa }}>
        <svg width="180" height="180" viewBox="0 0 10 10">
          {n.map((c, x) => c.bits.map((b, y) => <circle key={`${x}-${y}`} cx={3 + x} cy={2 + y} r=".38" fill={b ? CORES.limao : CORES.apagado} />))}
        </svg>
      </div>
    ),
    size,
  );
}
