import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CartazA4, PASSOS_CLIENTE, PASSOS_PROFISSIONAL } from "@/components/CartazA4";
import { garantirAdmin } from "@/lib/adminServidor";
import { limparEtiqueta } from "@/lib/origem";

export const metadata: Metadata = { title: "Cartaz com QR · NaRota", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Cartaz A4 para condomínio, comércio ou mural. A etiqueta conta quem chegou por ele, na aba "De onde vêm". */
export default async function CartazComEtiqueta({ searchParams }: { searchParams: Promise<{ o?: string; para?: string }> }) {
  await garantirAdmin();
  const b = await searchParams;
  const etiqueta = limparEtiqueta(b.o);
  if (!etiqueta) notFound();
  const voltar = { href: "/admin?aba=origens", t: "Voltar" };
  return b.para === "profissionais" ? (
    <CartazA4
      voltar={voltar}
      caminho={`/profissionais?o=${etiqueta}`}
      titulo="Pegue mais serviço na sua região."
      texto="Diarista, eletricista, encanador, pintor e outros. Anunciar é grátis e ninguém fica com parte do seu serviço."
      passos={PASSOS_PROFISSIONAL}
    />
  ) : (
    <CartazA4
      voltar={voltar}
      caminho={`/bem-vindo?o=${etiqueta}`}
      titulo="Precisa de um conserto ou de uma faxina?"
      texto="Ache diarista, eletricista, encanador e outros profissionais da sua região. Você fala direto com eles, sem taxa."
      passos={PASSOS_CLIENTE}
    />
  );
}
