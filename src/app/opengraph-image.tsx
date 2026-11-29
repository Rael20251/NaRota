import { ImageResponse } from "next/og";

export const alt = "NaRota · Quem faz, perto de você";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Imagem que aparece quando o link do NaRota é compartilhado no WhatsApp e redes.
export default function Imagem() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#0E0F12", color: "white" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <svg width="96" height="96" viewBox="0 0 64 64">
            <path d="M32 8c10 0 18 8 18 18 0 12-14 23-18 28-4-5-18-16-18-28 0-10 8-18 18-18Z" fill="#C6F432" />
            <circle cx="32" cy="26" r="7" fill="#0E0F12" />
          </svg>
          <span style={{ fontSize: 72, fontWeight: 800 }}>NaRota</span>
        </div>
        <div style={{ display: "flex", marginTop: 48, fontSize: 64, fontWeight: 800, lineHeight: 1.1 }}>
          Quem faz,&nbsp;<span style={{ color: "#C6F432" }}>perto de você.</span>
        </div>
        <div style={{ display: "flex", marginTop: 24, fontSize: 32, color: "rgba(255,255,255,0.7)" }}>
          Profissionais e vagas no DF e no Entorno. Chame no WhatsApp, sem taxa.
        </div>
      </div>
    ),
    size,
  );
}
