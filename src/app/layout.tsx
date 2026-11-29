import type { Metadata, Viewport } from "next";
import "./globals.css";

import { SITE_URL } from "@/lib/site";

const descricao =
  "Encontre diarista, eletricista e outros profissionais perto de você no DF e no Entorno, ou divulgue seu trabalho de graça.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "NaRota · Quem faz, perto de você",
  description: descricao,
  applicationName: "NaRota",
  openGraph: { type: "website", locale: "pt_BR", siteName: "NaRota", title: "NaRota · Quem faz, perto de você", description: descricao },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0E0F12" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
