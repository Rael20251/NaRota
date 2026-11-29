import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

import { SITE_URL } from "@/lib/site";
import { MovimentoGlobal } from "@/components/movimento/MovimentoGlobal";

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
    <html lang="pt-BR" className={`${texto.variable} ${titulo.variable}`} suppressHydrationWarning>
      <head>
        {/* Marca, antes de pintar a tela, se a pessoa aceita animações. Assim os títulos não "piscam". */}
        <script dangerouslySetInnerHTML={{ __html: `if(!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("anima")` }} />
      </head>
      <body className="min-h-screen font-sans">
        {children}
        <div id="progresso-rolagem" aria-hidden="true" />
        <div className="granulado" aria-hidden="true" />
        <div id="cursor-anel" aria-hidden="true"><span id="cursor-rotulo" /></div>
        <div id="cursor-ponto" aria-hidden="true" />
        <MovimentoGlobal />
      </body>
    </html>
  );
}
