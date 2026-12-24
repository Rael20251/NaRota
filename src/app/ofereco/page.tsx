import Link from "next/link";
import { CadastroProfissional } from "@/components/CadastroProfissional";
import { Pagina } from "@/components/Pagina";
import { ContaSuspensa, LimiteGratis } from "@/components/PrecisaEntrar";
import { anuncioParaEditar } from "@/lib/contas";
import { identificacaoDaConta } from "@/lib/identificacao";
import { categorias, regioes } from "@/lib/catalogo";
import { situacaoParaPublicar } from "@/lib/publicar";
import { formatarTelefone } from "@/lib/telefone";
import { whatsappAtivo } from "@/lib/whatsapp";
import { ForaDaArea } from "@/components/ForaDaArea";
import { paginaForaDaArea } from "@/lib/area";

export const metadata = { title: "Divulgar meu trabalho · NaRota", description: "Crie de graça o anúncio do seu trabalho e seja encontrado por clientes perto de você no DF e no Entorno." };

type Busca = { tipo?: string; editar?: string; retomar?: string; categoria?: string; regiao?: string; nome?: string };

export default async function Ofereco({ searchParams }: { searchParams: Promise<Busca> }) {
  const { tipo, editar, retomar, categoria, regiao, nome } = await searchParams;
  // Cadastro assistido: /ofereco?categoria=diarista&regiao=aguas-claras&nome=Maria já abre preenchido.
  const sugestao = {
    categoria: categorias.some((c) => c.slug === categoria) ? categoria : undefined,
    regiao: regioes.some((r) => r.slug === regiao) ? regiao : undefined,
    nome: typeof nome === "string" && nome.trim().length >= 2 ? nome.trim().slice(0, 60) : undefined,
  };
  const tipoInicial = tipo === "trabalho" ? "trabalho" : tipo === "servicos" ? "servicos" : undefined;
  const s = await situacaoParaPublicar();
  const moldura = (filho: React.ReactNode, titulo = "Divulgue seu trabalho de graça") => (
    <Pagina coluna="media" titulo={titulo} sub="Toque na sua profissão, marque o que faz e onde atende. Leva uns 5 minutos.">
      {filho}
      <p className="mt-6 text-center text-sm text-grafite/60">
        Quer receber mais chamadas? Veja as <Link href="/dicas" className="font-semibold underline underline-offset-4">dicas para montar um bom anúncio</Link>.
      </p>
    </Pagina>
  );

  if (await paginaForaDaArea("anuncio")) return moldura(<ForaDaArea oQue="publicar um anúncio" voltar="/ofereco" />);
  if (s.tipo === "livre") return moldura(<CadastroProfissional exigirCodigo={whatsappAtivo()} tipoInicial={tipoInicial} retomar={retomar === "1"} sugestao={sugestao} />);
  // Sem conta, a pessoa preenche tudo primeiro e só entra na hora de publicar.
  if (s.tipo === "entrar") return moldura(<CadastroProfissional exigirCodigo={whatsappAtivo()} tipoInicial={tipoInicial} entrarAntes="/ofereco?retomar=1" sugestao={sugestao} />);

  if (s.tipo === "bloqueada") return moldura(<ContaSuspensa />);

  const inicial = { nome: s.conta.nome, zap: formatarTelefone(s.conta.telefone) };
  const [atual, identificacaoAtual] = await Promise.all([anuncioParaEditar(s.conta.id, editar && /^[0-9a-f-]{36}$/i.test(editar) ? editar : undefined), identificacaoDaConta(s.conta.id).catch(() => null)]);
  if (editar && atual) return moldura(<CadastroProfissional exigirCodigo={whatsappAtivo()} inicial={inicial} editar={atual} identificacaoAtual={identificacaoAtual} />, "Editar meu anúncio");
  const limite = s.conta.plano === "pro" ? 10 : 1;
  if (s.anuncios.filter((a) => a.status !== "oculto").length >= limite) {
    return moldura(<LimiteGratis texto="No plano grátis cabe 1 anúncio ativo. Você pode editar o seu ou excluir para criar outro." />);
  }
  return moldura(<CadastroProfissional exigirCodigo={whatsappAtivo()} tipoInicial={tipoInicial} inicial={inicial} retomar={retomar === "1"} sugestao={sugestao} identificacaoAtual={identificacaoAtual} />);
}
