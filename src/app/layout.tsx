import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

import { SITE_URL } from "@/lib/site";

const texto = Inter({ subsets: ["latin"], variable: "--fonte-texto", display: "swap" });
const titulo = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--fonte-titulo", display: "swap" });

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

export const viewport: Viewport = { themeColor: "#FFFFFF" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${texto.variable} ${titulo.variable}`}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
