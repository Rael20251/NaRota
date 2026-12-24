import Link from "next/link";
import { Pagina } from "@/components/Pagina";
import { Texto } from "@/components/Texto";
import { canaisSuporte } from "@/lib/suporte";
import { controlador, VERSAO_TERMOS, VIGENCIA_TERMOS } from "@/lib/termos";

export const metadata = { title: "Termos de Uso · NaRota", description: "As regras de uso do NaRota, a plataforma de anúncios de profissionais do DF e do Entorno." };

/*
 * Base legal considerada: Código Civil, Código de Defesa do Consumidor (Lei 8.078/1990), Marco Civil da Internet
 * (Lei 12.965/2014, com a tese do STF de 2025 sobre o art. 19), LGPD (Lei 13.709/2018), Decreto 7.962/2013
 * (comércio eletrônico) e Lei Complementar 150/2015 (trabalho doméstico).
 * Deve ser revisado por advogado antes de mudanças grandes no negócio (ex.: cobrar comissão ou receber pagamentos).
 */
export default function Termos() {
  const c = controlador();
  const canais = canaisSuporte();
  const email = canais.email ?? c.email;
  return (
    <Pagina coluna="media" titulo="Termos de Uso" sub="As regras para usar o NaRota. Leia com calma: ao usar o site, você concorda com elas.">
      <Texto>
        <p className="!mt-0 rounded-xl bg-limao-claro p-3 text-sm font-semibold">
          Versão {VERSAO_TERMOS} · em vigor desde {VIGENCIA_TERMOS}
        </p>

        <h2>Resumo em 6 pontos</h2>
        <ul>
          <li>O NaRota é um site de anúncios (classificados). Ele mostra quem faz serviços e permite começar a conversa pelo WhatsApp.</li>
          <li>O NaRota não presta os serviços, não é empregador, não intermedeia pagamentos e não cobra comissão de ninguém.</li>
          <li>Preço, horário, forma de pagamento e o próprio serviço são combinados direto entre quem contrata e quem faz.</li>
          <li>Cada pessoa responde pelo que anuncia, pelo que combina e pelo que faz.</li>
          <li>Anunciar, buscar e chamar são grátis. Só o destaque é pago, e é opcional.</li>
          <li>Golpes, mentiras e discriminação levam à remoção do anúncio e da conta.</li>
        </ul>

        <h2>1. Quem somos</h2>
        <p>
          O NaRota (o “site”) é mantido por {c.nome ? <b>{c.nome}</b> : "seu responsável"}
          {c.documento ? `, ${c.documento}` : ""}, com sede em {c.cidade}. Neste texto, “nós” é o NaRota e “você” é quem usa o site,
          com ou sem conta.
        </p>

        <h2>2. Aceite destes Termos</h2>
        <p>
          Ao criar uma conta, publicar um anúncio ou uma vaga, pedir orçamento, indicar um profissional ou marcar a caixa “Li e aceito”,
          você declara que leu e concorda com estes Termos e com a <Link href="/privacidade">Política de Privacidade</Link>. Guardamos a
          data, a versão aceita e o endereço IP como prova do aceite. Se não concordar, não use o site.
        </p>

        <h2>3. O que o NaRota faz</h2>
        <p>
          O NaRota é uma plataforma de anúncios que aproxima pessoas do Distrito Federal e do Entorno: quem precisa de um serviço encontra
          quem faz, e quem oferece trabalho encontra interessados. O site mostra perfis, vagas, avaliações e selos, e abre a conversa
          pelo WhatsApp. A partir desse contato, a negociação é só entre as pessoas.
        </p>

        <h2>4. O que o NaRota não faz</h2>
        <ul>
          <li>Não presta, não executa e não supervisiona os serviços anunciados, e não é parte do acordo entre as pessoas.</li>
          <li>Não é empregador, agência de empregos, cooperativa nem intermediador de mão de obra.</li>
          <li>Não define preço, horário, forma de trabalho ou regras para ninguém, e não exige exclusividade.</li>
          <li>Não recebe, não guarda e não repassa o pagamento dos serviços, e não cobra comissão ou taxa por contato.</li>
          <li>Não garante que você vai contratar ou ser contratado, nem a qualidade, a segurança, o preço ou o resultado do serviço.</li>
        </ul>

        <h2>5. Sem vínculo de emprego</h2>
        <p>
          Quem anuncia trabalha por conta própria e decide livremente se aceita cada serviço. Não existe vínculo de emprego, sociedade ou
          representação entre o NaRota e quem anuncia, nem entre o NaRota e os motoristas parceiros.
        </p>
        <p>
          Atenção, quem contrata: as obrigações de uma contratação (inclusive as trabalhistas e previdenciárias) são suas. Por exemplo, pela
          Lei Complementar 150/2015, quem trabalha na mesma casa por mais de 2 dias por semana pode ser considerado empregado doméstico,
          com carteira assinada. Se tiver dúvida, procure orientação antes de combinar.
        </p>

        <h2>6. Cadastro e conta</h2>
        <ul>
          <li>Você precisa ter 18 anos ou mais.</li>
          <li>Informe dados verdadeiros e atualizados. Você responde pelo que fizerem com a sua conta: não compartilhe o acesso.</li>
          <li>A conta grátis permite 1 anúncio de perfil e 1 vaga aberta por vez. O plano Pro permite até 10 de cada; quando ele acaba, o que já está no ar continua, mas não dá para criar outros acima do limite grátis.</li>
          <li>Você pode apagar a conta quando quiser, em “Minha conta”.</li>
        </ul>

        <h2>7. Responsabilidades de quem anuncia</h2>
        <ul>
          <li>Anunciar só o que sabe e pode fazer, com fotos e descrições verdadeiras e suas.</li>
          <li>Ter 18 anos ou mais.</li>
          <li>
            Ter as licenças, registros e autorizações exigidos. Contador (CRC), personal trainer (CREF), nutricionista (CRN), fisioterapeuta
            (CREFITO) e técnico de enfermagem (COREN) só publicam com o número do registro, conferido pela equipe. Projeto elétrico, laudo e
            ART só com CREA ou CFT; serviços veterinários só com CRMV.
          </li>
          <li>
            Cuidador de idosos e babá só vão ao ar com a identidade conferida (verificação nível 2) e a certidão de antecedentes criminais.
            Os códigos das certidões são apagados depois da conferência; guardamos só a data.
          </li>
          <li>Cumprir o que combinar, emitir recibo ou nota quando a lei exigir e pagar seus próprios impostos.</li>
          <li>Ao publicar uma vaga: informar o valor real, pagar o combinado e nunca cobrar nada de quem se candidata.</li>
        </ul>

        <h2>8. Cuidados de quem contrata</h2>
        <ul>
          <li>Confira o perfil, as avaliações e os selos, e converse antes de fechar.</li>
          <li>Combine por escrito (no próprio WhatsApp) o serviço, o preço, a data e a forma de pagamento.</li>
          <li>
            Desconfie de quem pede pagamento adiantado, códigos ou dados bancários. Veja as{" "}
            <Link href="/seguranca">dicas de segurança</Link>.
          </li>
        </ul>

        <h2>9. Limites da nossa responsabilidade</h2>
        <p>
          Como o NaRota só aproxima as pessoas e não participa do serviço nem do pagamento, não respondemos por: atos, falas ou omissões de
          usuários; qualidade, atraso, preço, danos ou falta de pagamento de um serviço; acordos feitos fora do site; nem por informações
          falsas dadas por usuários. Respondemos pelo que é nosso: o funcionamento do site, o destaque que você comprar e o cuidado com os
          seus dados, sempre nos limites da lei e sem afastar direitos que o Código de Defesa do Consumidor garante a você.
        </p>
        <p>
          O site pode ficar fora do ar para manutenção ou por falhas de terceiros (hospedagem, internet, WhatsApp). Faremos o possível para
          voltar logo, mas não garantimos funcionamento sem interrupções.
        </p>

        <h2>10. O que é proibido</h2>
        <ul>
          <li>Perfis, vagas ou avaliações falsos; usar dados ou fotos de outra pessoa.</li>
          <li>Golpes, cobrança de quem procura trabalho, pedir dinheiro adiantado de forma enganosa.</li>
          <li>Discriminação (de raça, cor, gênero, orientação sexual, religião, idade, deficiência ou origem), assédio, ameaça ou ofensa.</li>
          <li>Trabalho infantil, trabalho em condições degradantes ou ilegais, e serviços proibidos por lei.</li>
          <li>
            Serviços de advocacia (a OAB não permite esse tipo de anúncio), segurança privada e vigilância (só empresas autorizadas pela
            Polícia Federal), procedimentos estéticos invasivos (como toxina botulínica e preenchimento), promessas de resultado em órgão
            público (como CNH sem exame ou cancelamento de multas), empréstimos, rifas e investimentos.
          </li>
          <li>Conteúdo sexual, violento ou que viole direitos de outras pessoas.</li>
          <li>Coletar dados de usuários, usar robôs, tentar invadir ou sobrecarregar o site.</li>
          <li>Indicar alguém sem conhecer a pessoa, ou usar a indicação para mandar propaganda.</li>
        </ul>

        <h2>11. Moderação, denúncias e remoção</h2>
        <p>
          Anúncios, vagas, fotos e avaliações passam por revisão antes de aparecer. Qualquer pessoa pode denunciar pelo botão “Denunciar”
          em cada perfil ou vaga, ou pelos canais da página <Link href="/ajuda">Ajuda e contato</Link>. Analisamos as denúncias e, havendo
          indício de conteúdo ilegal ou contrário a estes Termos, ocultamos o conteúdo sem precisar de ordem judicial. Também podemos
          suspender ou encerrar contas.
        </p>
        <p>
          Quem teve conteúdo removido é avisado, quando possível, e pode pedir revisão pelos mesmos canais, explicando os motivos. Quando a
          lei mandar, guardamos e entregamos registros às autoridades.
        </p>

        <h2>12. Avaliações</h2>
        <p>
          Só avalia quem confirmou que o serviço foi combinado. As avaliações passam por moderação e ficam ocultas até as duas partes
          avaliarem ou até 14 dias. Quem foi avaliado pode contestar pelo link “Contestar”. Removemos avaliações com ofensas, dados
          pessoais ou acusações sem relação com o serviço. A avaliação é a opinião de quem escreveu, não do NaRota.
        </p>

        <h2>13. Selos e indicações</h2>
        <p>
          Cada selo diz exatamente o que foi conferido (por exemplo, telefone ou documento) e não é garantia sobre a pessoa nem sobre o
          serviço. “Indicado por clientes” mostra quantas pessoas disseram conhecer e recomendar o profissional; os recados são de quem
          indicou.
        </p>
        <p>
          Quem indica um profissional declara que o conhece e que ele não se oporia a receber um convite do NaRota. Usamos o contato dele
          só para esse convite (veja a <Link href="/privacidade">Política de Privacidade</Link>).
        </p>

        <h2>14. Destaque pago</h2>
        <ul>
          <li>O destaque é opcional, tem preço e duração mostrados antes de pagar e aparece sempre identificado como “Destaque”.</li>
          <li>
            Cabem até 3 perfis em destaque por profissão em cada região. O destaque vale nas regiões mostradas antes de pagar; se você
            mudar as regiões ou a profissão do anúncio depois, ele não passa para as novas. Na busca sem profissão ou região escolhida, os
            destaques se revezam no topo.
          </li>
          <li>Ele melhora a posição do anúncio na busca, mas não altera avaliações, não esconde outros anúncios e não garante contratação.</li>
          <li>O pagamento é feito por Pix, pelo Mercado Pago. O NaRota não vê dados do seu banco.</li>
          <li>
            Direito de arrependimento: você pode desistir em até 7 dias da compra e devolvemos o valor pago, pelo canal de contato
            (Código de Defesa do Consumidor, art. 49).
          </li>
          <li>Se o anúncio for removido por descumprir estes Termos, o destaque acaba e não há devolução depois desse prazo.</li>
        </ul>

        <h2>15. Motorista parceiro</h2>
        <p>
          O motorista parceiro divulga o NaRota com um QR code próprio. A participação é voluntária e não cria vínculo de emprego nem de
          representação. Qualquer pagamento ao motorista só existe se combinado por escrito à parte. O motorista vê apenas números
          (leituras do QR, contas e anúncios), nunca os dados de quem leu o QR.
        </p>

        <h2>16. Conteúdo que você envia</h2>
        <p>
          O que você publica (textos, fotos, avaliações) continua sendo seu. Você nos autoriza, sem custo, a mostrar, guardar e adaptar o
          formato desse conteúdo no site e na divulgação do próprio anúncio, enquanto ele estiver publicado. Você garante que tem direito
          sobre o que envia. A marca, o nome, o visual e o código do NaRota são nossos e não podem ser copiados.
        </p>

        <h2>17. Mudanças nestes Termos</h2>
        <p>
          Podemos atualizar estes Termos. A versão e a data ficam no topo da página. Mudanças importantes são avisadas no site ou por
          e-mail antes de valer, e, quando necessário, pediremos um novo aceite.
        </p>

        <h2>18. Lei e foro</h2>
        <p>
          Estes Termos seguem as leis do Brasil. Se você for consumidor, pode resolver qualquer conflito no foro da sua cidade. Nos demais
          casos, fica eleito o foro de Brasília, DF. Antes de ir à Justiça, procure a gente: a maioria dos problemas se resolve rápido
          pelos canais de contato. Você também pode usar o consumidor.gov.br.
        </p>

        <h2>19. Contato</h2>
        <p>
          Dúvidas, denúncias e pedidos: botão de denúncia em cada perfil ou vaga, página <Link href="/ajuda">Ajuda e contato</Link>
          {email ? (
            <>
              {" "}ou o e-mail <a href={`mailto:${email}`}>{email}</a>
            </>
          ) : null}
          .
        </p>
      </Texto>
    </Pagina>
  );
}
