import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Ícone para "Adicionar à tela de início" no iPhone (o SVG não é aceito lá).
export default function IconeApple() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0E0F12" }}>
        <svg width="140" height="140" viewBox="0 0 64 64">
          <path d="M32 8c10 0 18 8 18 18 0 12-14 23-18 28-4-5-18-16-18-28 0-10 8-18 18-18Z" fill="#C6F432" />
          <circle cx="32" cy="26" r="7" fill="#0E0F12" />
        </svg>
      </div>
    ),
    size,
  );
}
