import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

import { SITE_URL } from "@/lib/site";
import { MovimentoGlobal } from "@/components/movimento/MovimentoGlobal";

// Fontes guardadas no próprio repositório: o build não depende mais do Google Fonts (que fazia o CI falhar às vezes).
const texto = localFont({ src: "./fontes/inter.woff2", weight: "100 900", variable: "--fonte-texto", display: "swap" });
const titulo = localFont({ src: "./fontes/plus-jakarta-sans.woff2", weight: "200 800", variable: "--fonte-titulo", display: "swap" });

const descricao =
  "Encontre diarista, eletricista e outros profissionais perto de você no DF e no Entorno, ou divulgue seu trabalho de graça.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "NaRota · Quem resolve aí na sua região",
  description: descricao,
  applicationName: "NaRota",
  // "./" vira o endereço de cada página (sem os filtros da busca): evita o Google ver a mesma tela como várias.
  alternates: { canonical: "./" },
  openGraph: { type: "website", locale: "pt_BR", siteName: "NaRota", title: "NaRota · Quem resolve aí na sua região", description: descricao, url: "./" },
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
        {/* Primeiro item do Tab: pula o cabeçalho e vai direto ao conteúdo. Só aparece ao receber foco. */}
        <a href="#conteudo" className="pular-para-conteudo">Ir para o conteúdo</a>
        {children}
        <div id="progresso-rolagem" aria-hidden="true" />
        <div className="granulado" aria-hidden="true" />
        <div id="cursor-anel" aria-hidden="true"><span id="cursor-rotulo" /></div>
        <div id="cursor-ponto" aria-hidden="true" />
        <MovimentoGlobal />
        {/* Vercel Web Analytics: visitas por página e de qual site vieram, sem cookies e sem identificar ninguém.
            Só no site da Vercel; precisa estar ligado no painel (Analytics → Enable), senão o script só dá 404. */}
        {process.env.VERCEL === "1" && (
          <>
            <script dangerouslySetInnerHTML={{ __html: "window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)}" }} />
            <script defer src="/_vercel/insights/script.js" />
          </>
        )}
      </body>
    </html>
  );
}
