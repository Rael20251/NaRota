import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NaRota · Quem faz, perto de você",
  description:
    "Encontre diarista, eletricista e outros profissionais perto de você em Brasília, ou divulgue seu trabalho de graça.",
};

export const viewport: Viewport = { themeColor: "#0E0F12" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
