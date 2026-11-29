import { Pagina } from "@/components/Pagina";
import { LimiteGratis, PrecisaEntrar } from "@/components/PrecisaEntrar";
import { PublicarVaga } from "@/components/PublicarVaga";
import { situacaoParaPublicar } from "@/lib/publicar";
import { formatarTelefone } from "@/lib/telefone";

export const metadata = { title: "Publicar diária ou vaga · NaRota" };

export default async function Contratar() {
  const s = await situacaoParaPublicar();
  let conteudo: React.ReactNode = <PublicarVaga />;
  if (s.tipo === "entrar") conteudo = <PrecisaEntrar proximo="/contratar" oQue="publicar uma vaga" />;
  if (s.tipo === "conta") {
    const abertas = s.vagas.filter((v) => v.status === "em_revisao" || v.status === "aberta").length;
    conteudo =
      abertas >= (s.conta.plano === "pro" ? 10 : 1) ? (
        <LimiteGratis texto="No plano grátis cabe 1 vaga aberta por vez. Encerre a atual em “Minha conta” para publicar outra." />
      ) : (
        <PublicarVaga inicial={{ quem: s.conta.contratanteNome ?? "", zap: formatarTelefone(s.conta.telefone) }} />
      );
  }
  return (
    <Pagina titulo="Publique uma diária ou vaga" sub="Grátis. Os interessados te chamam direto no WhatsApp.">
      {conteudo}
    </Pagina>
  );
}
