import Link from "next/link";
import { Pagina } from "@/components/Pagina";
import { Cartao, estiloBotao, estiloBotaoClaro } from "@/components/ui";
import { canaisSuporte } from "@/lib/suporte";

export const metadata = { title: "Ajuda e contato · NaRota", description: "Dúvidas sobre como buscar, anunciar e contratar pelo NaRota, e como falar com a gente." };

const temas = [
  {
    id: "cadastro",
    titulo: "Cadastro e anúncio",
    itens: [
      ["Como anuncio meu trabalho?", "Em “Ofereço meus serviços”, conte o que você faz. A gente organiza o perfil, você confere e publica."],
      ["Por que meu anúncio não aparece?", "Todo anúncio e toda vaga passam por uma revisão rápida antes de aparecer. Normalmente sai no mesmo dia."],
      ["Editar tira meu anúncio do ar?", "Não. Preço, dias e turnos mudam na hora. Texto, serviços e cidades passam por uma revisão rápida, e a versão de antes continua na busca enquanto isso. A exceção é trocar o registro profissional: aí o anúncio volta depois de conferido."],
      ["O código do WhatsApp não chegou", "Confira se o número tem DDD e é o mesmo do seu WhatsApp. Você pode pedir outro código depois de alguns minutos."],
      ["O que é o selo “Telefone confirmado”?", "Quer dizer que o número do anúncio recebeu e devolveu o código. Não é garantia sobre a pessoa nem sobre o serviço."],
      ["Por que recebi a pergunta “Fechou?”?", "Alguns dias depois de um contato pelo NaRota, perguntamos se o serviço fechou. Quem confirma pode avaliar. A pergunta vai por e-mail ou WhatsApp, uma vez por contato (se você responder “ainda não”, perguntamos de novo depois)."],
      ["Como mudo ou apago meu anúncio?", "Se você tem conta, entre em “Minha conta”. Se publicou sem conta, fale com a equipe pelos canais abaixo."],
    ],
  },
  {
    id: "acesso",
    titulo: "Acesso à conta",
    itens: [
      ["O código não chegou", "Confira a caixa de spam e se o e-mail está certo. Você pode pedir outro código depois de alguns segundos."],
      ["Não consigo entrar", "Peça um código novo. Se continuar, fale com a equipe informando o e-mail usado."],
    ],
  },
  {
    id: "pagamento",
    titulo: "Pagamento do destaque",
    itens: [
      ["Preciso pagar para aparecer?", "Não. Perfil, vaga e contato são grátis. Só o destaque (marcado como Patrocinado) é pago."],
      ["Quantos perfis cabem no destaque?", "Até 3 por profissão em cada região. Antes de pagar, a página mostra em quais regiões ainda há vaga e quando abre a próxima."],
      ["Paguei e o destaque não apareceu", "Fale com a equipe com o comprovante do Pix. O destaque só é ligado depois da confirmação do pagamento."],
    ],
  },
  {
    id: "denuncias",
    titulo: "Denúncias e segurança",
    itens: [
      ["Alguém pediu dinheiro adiantado", "Não pague nada adiantado para conseguir vaga ou serviço. Denuncie o anúncio pelo link na página dele."],
      ["Quero denunciar um perfil ou vaga", "Use o botão “Denunciar” na página do anúncio ou o formulário de denúncia. A equipe analisa cada caso."],
    ],
  },
] as const;

export default function Ajuda() {
  const canais = canaisSuporte();
  const temCanal = !!(canais.whatsapp || canais.email);
  return (
    <Pagina titulo="Ajuda e contato" sub="Respostas rápidas sobre cadastro, acesso, pagamento e denúncias.">
      <nav aria-label="Temas" className="flex flex-wrap gap-2">
        {temas.map((t) => (
          <a key={t.id} href={`#${t.id}`} className="rounded-full bg-white px-4 py-2 text-sm font-bold ring-1 ring-linha hover:ring-grafite">
            {t.titulo}
          </a>
        ))}
      </nav>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {temas.map((t) => (
            <Cartao key={t.id}>
              <h2 id={t.id} className="scroll-mt-4 titulo-cartao">{t.titulo}</h2>
              <div className="mt-3 divide-y divide-linha">
                {t.itens.map(([p, r]) => (
                  <details key={p} className="group py-3">
                    <summary className="cursor-pointer list-none font-semibold">
                      <span className="mr-2 inline-block transition group-open:rotate-90" aria-hidden="true">›</span>
                      {p}
                    </summary>
                    <p className="mt-2 text-sm text-grafite/70">{r}</p>
                  </details>
                ))}
              </div>
              {t.id === "denuncias" && (
                <Link href="/denunciar" className={`${estiloBotaoClaro} mt-3`}>Fazer uma denúncia</Link>
              )}
            </Cartao>
          ))}
        </div>

        <aside className="space-y-4">
          <Cartao>
            <h2 className="titulo-cartao">Fale com a equipe</h2>
            {temCanal ? (
              <div className="mt-3 grid gap-2">
                {canais.whatsapp && (
                  <a href={`https://wa.me/${canais.whatsapp}`} target="_blank" rel="noopener noreferrer" className={estiloBotao}>
                    WhatsApp do suporte
                  </a>
                )}
                {canais.email && (
                  <a href={`mailto:${canais.email}`} className={estiloBotaoClaro}>{canais.email}</a>
                )}
                {canais.horario && <p className="text-sm text-grafite/60">Atendimento: {canais.horario}</p>}
              </div>
            ) : (
              <p className="mt-2 text-sm text-grafite/60">
                Os canais de atendimento estão sendo configurados. Para problemas com um anúncio, use o formulário de denúncia.
              </p>
            )}
          </Cartao>
          <Cartao>
            <h2 className="titulo-cartao">Seus dados</h2>
            <p className="mt-1 text-sm text-grafite/60">Para ver, corrigir ou apagar seus dados, veja a Política de Privacidade.</p>
            <Link href="/privacidade" className="mt-2 inline-block text-sm font-semibold underline underline-offset-4">Política de Privacidade</Link>
          </Cartao>
        </aside>
      </div>
    </Pagina>
  );
}
