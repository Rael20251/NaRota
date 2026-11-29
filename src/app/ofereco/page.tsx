import Link from "next/link";
import { CadastroProfissional } from "@/components/CadastroProfissional";
import { Pagina } from "@/components/Pagina";
import { LimiteGratis, PrecisaEntrar } from "@/components/PrecisaEntrar";
import { anuncioParaEditar } from "@/lib/contas";
import { situacaoParaPublicar } from "@/lib/publicar";
import { formatarTelefone } from "@/lib/telefone";
import { whatsappAtivo } from "@/lib/whatsapp";

export const metadata = { title: "Divulgar meu trabalho · NaRota" };

export default async function Ofereco({ searchParams }: { searchParams: Promise<{ tipo?: string; editar?: string }> }) {
  const { tipo, editar } = await searchParams;
  const tipoInicial = tipo === "trabalho" ? "trabalho" : tipo === "servicos" ? "servicos" : undefined;
  const s = await situacaoParaPublicar();
  const moldura = (filho: React.ReactNode, titulo = "Divulgue seu trabalho de graça") => (
    <Pagina titulo={titulo} sub="Conte o que você faz em texto ou áudio. A gente monta o perfil, você confere e publica.">
      {filho}
      <p className="mt-6 text-center text-sm text-grafite/60">
        Quer receber mais chamadas? Veja as <Link href="/dicas" className="font-semibold underline underline-offset-4">dicas para montar um bom anúncio</Link>.
      </p>
    </Pagina>
  );

  if (s.tipo === "livre") return moldura(<CadastroProfissional exigirCodigo={whatsappAtivo()} tipoInicial={tipoInicial} />);
  if (s.tipo === "entrar") return moldura(<PrecisaEntrar proximo={`/ofereco${tipo ? `?tipo=${tipo}` : ""}`} oQue="anunciar seu trabalho" />);

  const inicial = { nome: s.conta.nome, zap: formatarTelefone(s.conta.telefone) };
  const atual = await anuncioParaEditar(s.conta.id);
  if (editar && atual) return moldura(<CadastroProfissional exigirCodigo={whatsappAtivo()} inicial={inicial} editar={atual} />, "Editar meu anúncio");
  const limite = s.conta.plano === "pro" ? 10 : 1;
  if (s.anuncios.filter((a) => a.status !== "oculto").length >= limite) {
    return moldura(<LimiteGratis texto="No plano grátis cabe 1 anúncio ativo. Você pode editar o seu ou excluir para criar outro." />);
  }
  return moldura(<CadastroProfissional exigirCodigo={whatsappAtivo()} tipoInicial={tipoInicial} inicial={inicial} />);
}
