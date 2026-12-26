import { Pagina } from "@/components/Pagina";
import Link from "next/link";
import { Texto } from "@/components/Texto";
import { canaisSuporte } from "@/lib/suporte";
import { controlador, VERSAO_TERMOS, VIGENCIA_TERMOS } from "@/lib/termos";

export const metadata = { title: "Política de Privacidade · NaRota", description: "Quais dados o NaRota guarda, por quanto tempo e como você pede para apagar." };

export default function Privacidade() {
  const canais = canaisSuporte();
  // Encarregado (DPO): definido na Vercel. Sem os dados, o texto avisa que serão publicados.
  const dpoNome = process.env.ENCARREGADO_NOME?.trim();
  const dpoEmail = process.env.ENCARREGADO_EMAIL?.trim();
  const c = controlador();
  const contato = dpoEmail || canais.email || c.email;
  return (
    <Pagina coluna="media" titulo="Política de Privacidade" sub="Como o NaRota trata seus dados pessoais, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).">
      <Texto>
        <p className="!mt-0 rounded-xl bg-limao-claro p-3 text-sm font-semibold">
          Versão {VERSAO_TERMOS} · em vigor desde {VIGENCIA_TERMOS}
        </p>
        <h2>Quem cuida dos seus dados</h2>
        <p>
          O controlador dos dados é {c.nome ? <b>{c.nome}</b> : "o responsável pelo NaRota"}
          {c.documento ? `, ${c.documento}` : ""}, em {c.cidade}. Para qualquer assunto de privacidade, fale com a gente
          {contato ? (
            <>
              {" "}pelo e-mail <a href={`mailto:${contato}`}>{contato}</a>
            </>
          ) : (
            <> pelos canais da página <Link href="/ajuda">Ajuda e contato</Link></>
          )}
          .
        </p>
        <h2>Dados que coletamos</h2>
        <ul>
          <li>Conta: e-mail (ou o nome e o e-mail que o Google informa, se você entrar com Google), nome público, telefone (WhatsApp) e cidade.</li>
          <li>Anúncio e vagas: categoria, descrição, cidades, dias e faixa de preço.</li>
          <li>Localização (opcional): só se você tocar em “Usar minha localização” no cadastro e permitir. A conta é feita no seu aparelho: recebemos a cidade e se ela foi confirmada, nunca o ponto exato.</li>
          <li>Motorista parceiro: aplicativo em que dirige, carro e região.</li>
          <li>Identificação do profissional (opcional): o CNPJ do MEI, que é dado público da Receita Federal e aparece no perfil junto com a situação dele (ativo ou não), ou o CPF, que nunca aparece no site: só a equipe vê, para conferir com o documento do selo de identidade. O CPF é apagado quando você tira a identificação ou apaga a conta.</li>
          <li>Habilitação do anúncio: a declaração de ter 18 anos ou mais e, quando a profissão exige, o número do registro no conselho (que aparece no perfil depois de conferido, como os próprios conselhos publicam) e os códigos de validação das certidões de antecedentes (só para cuidador e babá; apagados assim que a equipe confere, fica só a data). Tudo é apagado junto com o anúncio.</li>
          <li>Selo de identidade (opcional): foto de um documento com foto e uma selfie segurando o documento. Ficam num armazenamento privado, só a equipe vê, por links que expiram em minutos, e são apagadas logo depois da conferência. Guardamos só o resultado (aprovado ou não) e a data.</li>
          <li>
            Uso: cliques no botão de WhatsApp (para registrar o pedido de contato) e um resumo do endereço IP (não dá para recuperar o IP)
            para barrar robôs e leituras repetidas do QR, apagado em até 1 dia.
          </li>
          <li>
            Prova do aceite: quando você aceita os Termos e esta Política (ao criar conta, publicar, pedir orçamento, indicar ou deixar o
            WhatsApp), guardamos a data, a versão aceita e o endereço IP. O IP é apagado depois de 6 meses (é o registro de acesso que o
            Marco Civil da Internet manda guardar); a data e a versão ficam 5 anos, para provar o aceite se houver disputa.
          </li>
          <li>
            QR do motorista parceiro: quando você lê o QR no carro, o código do motorista fica guardado num cookie por 30 dias e contamos
            a leitura (e se foi a primeira vez neste aparelho). Se você criar conta ou anunciar nesse período, isso conta para o motorista.
            O motorista vê só números (leituras, pessoas novas, contas, anúncios e contatos), nunca seu nome, telefone ou e-mail.
          </li>
          <li>
            De onde você chegou: se você abriu o site por um link de divulgação (ex.: do Instagram ou de um cartaz) ou veio de outro site
            (ex.: Google), guardamos só esse nome num cookie por 30 dias, contamos a chegada e, se você criar conta, anotamos a origem nela.
            Serve para saber qual divulgação funciona; nos relatórios aparecem só números.
          </li>
          <li>
            Estatísticas de visitas (Vercel Web Analytics): páginas vistas, tipo de aparelho, país e site de origem, sem cookies e sem
            identificar quem visitou.
          </li>
          <li>Indicação de profissional: o nome, o WhatsApp e a profissão de quem foi indicado, e o nome de quem indicou. Usamos o WhatsApp só para um convite. Se o profissional não anunciar, apagamos a indicação depois de 60 dias; se anunciar, ela passa a contar no perfil dele (o primeiro nome e o motivo de quem indicou só aparecem com a permissão dessa pessoa).</li>
          <li>Buscas: quantas buscas houve por profissão e cidade em cada dia, sem identificar quem buscou.</li>
          <li>Agenda do profissional (opcional): os compromissos que você mesmo anota, visíveis só para você.</li>
          <li>Destaque pago: e-mail, produto e valor, enviados ao Mercado Pago para gerar o Pix. O NaRota não vê dados do seu banco.</li>
          <li>
            Loja parceira: nome da loja, responsável, WhatsApp, ramo e regiões que você envia em <Link href="/lojas">Para lojas</Link>, para a equipe
            falar com você; se a parceria começar, também e-mail e endereço da loja. Interesse sem resposta é apagado depois de 6 meses. Contamos
            quantas vezes a loja apareceu e foi aberta, só em números, sem identificar quem viu.
          </li>
          <li>Alertas de busca (opcional, com seu consentimento): e-mail e os filtros escolhidos. Cada e-mail traz um link para cancelar.</li>
          <li>
            Confirmação do WhatsApp: o número confirmado e um resumo do código (o código em si não fica guardado). Mensagens enviadas pelo
            NaRota (código e “Fechou?”) ficam registradas para conferir falhas.
          </li>
          <li>
            “Fechou?”: quem publicou recebe a pergunta no WhatsApp do anúncio ou no e-mail da conta. Quem chamou recebe no e-mail se estava
            na conta, ou no WhatsApp se deixar o número e aceitar; esse número não aparece para ninguém. O e-mail pode ser desligado em Minha conta.
          </li>
          <li>Avaliações e denúncias que você envia ou recebe.</li>
          <li>Fotos dos trabalhos que você põe no anúncio (públicas depois da revisão; você pode apagar quando quiser).</li>
          <li>Pedido de orçamento: nome, WhatsApp e a descrição do serviço, enviados com seu consentimento para até 3 profissionais da região escolhida.</li>
          <li>Dia do serviço, confirmação de presença e se o profissional compareceu, para os lembretes e o indicador de comparecimento do perfil.</li>
          <li>Número de visitas a cada anúncio, por dia e sem identificar quem visitou.</li>
          <li>Favoritos e contatos de “Meus profissionais” ficam guardados no seu próprio celular (e, se você entrou na conta, os contatos ficam ligados a ela).</li>
        </ul>
        <h2>Para que usamos</h2>
        <ul>
          <li>Mostrar seu perfil ou vaga e permitir que as pessoas te chamem.</li>
          <li>Registrar se o serviço fechou e liberar avaliações.</li>
          <li>Prevenir golpes, perfis falsos e abusos.</li>
          <li>Medir quantas visitas e cadastros vieram de cada motorista parceiro, de forma agregada.</li>
          <li>Mandar avisos sobre o que você fez no site (anúncio aprovado, pedido de orçamento, vaga nova na sua área, lembrete da véspera, lembrete para chamar de novo quem já te atendeu, resumo da semana). Dá para desligar em Minha conta.</li>
        </ul>
        <h2>O que não fazemos</h2>
        <ul>
          <li>Não vendemos seus dados.</li>
          <li>Não mostramos endereço residencial; só a cidade ou região administrativa.</li>
          <li>Não exibimos seu telefone no perfil nem no código da página: o número só é entregue a quem toca em “Chamar”, o pedido de contato fica registrado e há limite de contatos por aparelho, para ninguém juntar números em massa.</li>
          <li>Documentos de verificação não ficam públicos e são apagados depois da conferência.</li>
        </ul>
        <h2>Cookies e dados guardados no seu aparelho</h2>
        <ul>
          <li>Login: cookies do Supabase Auth que mantêm você conectado. Saem quando você clica em “Sair”.</li>
          <li>Origem: o código do motorista do QR (narota_origem), o do colega que indicou (narota_convite) e o nome da divulgação ou do site por onde você chegou (narota_fonte), por 30 dias.</li>
          <li>Rascunhos: o anúncio ou a vaga que você começou a preencher fica no próprio navegador (até 2 dias) para não se perder ao entrar na conta.</li>
          <li>Favoritos e “Meus profissionais”: no próprio navegador.</li>
          <li>Não usamos cookies de propaganda nem de rastreamento de outras empresas.</li>
        </ul>
        <h2>Com quem compartilhamos</h2>
        <p>Só com as empresas que fazem o site funcionar, e só o necessário para cada serviço:</p>
        <ul>
          <li>Supabase: banco de dados, login e fotos (servidores em São Paulo).</li>
          <li>Vercel: hospedagem do site.</li>
          <li>Google: login com Google, quando você escolhe essa opção, e envio dos e-mails do site.</li>
          <li>Mercado Pago: pagamento do destaque e da loja parceira por Pix.</li>
          <li>Meta (WhatsApp): mensagens automáticas, quando ligadas.</li>
        </ul>
        <p>
          Algumas dessas empresas podem processar dados fora do Brasil. Nesses casos, a transferência segue as regras da LGPD (art. 33),
          com as garantias contratuais oferecidas por elas.
        </p>
        <h2>Bases legais (LGPD, art. 7º)</h2>
        <ul>
          <li>Execução de contrato e procedimentos a seu pedido: conta, anúncio, vaga, pedido de orçamento, contato pelo WhatsApp, avaliações e destaque pago.</li>
          <li>Legítimo interesse: segurança, prevenção de golpes e robôs, moderação, números agregados do QR e convite a profissionais indicados por clientes. Você pode se opor pelos canais de contato.</li>
          <li>Cumprimento de obrigação legal: registros de acesso (Marco Civil, art. 15) e dados fiscais do pagamento do destaque.</li>
          <li>Exercício de direitos: guardar a prova do aceite e registros para nos defender em processos.</li>
          <li>Consentimento: selo de identidade (documento e selfie), alertas de busca, “Fechou?” no WhatsApp de quem só clicou e mensagens opcionais. Você pode retirar quando quiser.</li>
        </ul>
        <h2>WhatsApp</h2>
        <p>
          As mensagens automáticas são enviadas pela plataforma oficial do WhatsApp (Meta), que recebe o número e o texto da mensagem
          só para entregá-la.
        </p>
        <h2>Seus direitos</h2>
        <p>
          Você pode confirmar se tratamos seus dados, ver, corrigir, baixar (portabilidade) e apagar seus dados, saber com quem
          compartilhamos, se opor a um tratamento e retirar consentimentos (LGPD, art. 18). Respondemos em até 15 dias. Com conta,
          faça isso em “Minha conta”; sem conta, peça pelos canais em <Link href="/ajuda">Ajuda e contato</Link>
          {canais.email ? ` ou pelo e-mail ${canais.email}` : ""}. Alertas de busca são cancelados pelo link do próprio e-mail. Se achar que seus dados foram mal usados, você também pode
          reclamar na Autoridade Nacional de Proteção de Dados (ANPD), em gov.br/anpd.
        </p>
        <h2>Por quanto tempo guardamos</h2>
        <ul>
          <li>Conta, anúncio e vagas: enquanto a conta estiver ativa. Ao apagar a conta, removemos na hora o perfil, as fotos, as vagas, a agenda, os pedidos de orçamento e o cadastro de motorista parceiro; o resto (como registros de contato sem seu nome) em até 30 dias.</li>
          <li>Documentos do selo de identidade: apagados logo depois da conferência.</li>
          <li>Resumo do IP contra robôs: até 1 dia.</li>
          <li>IP da prova de aceite: 6 meses. Data e versão do aceite: 5 anos.</li>
          <li>Indicação de profissional que não anunciou: 60 dias.</li>
          <li>Pagamentos do destaque: pelo prazo que a lei fiscal exigir (em geral, 5 anos).</li>
          <li>Números do QR, das origens e das buscas: só como contagem, sem identificar ninguém.</li>
        </ul>
        <p>Podemos guardar por mais tempo o que uma autoridade ou a Justiça mandar guardar.</p>
        <h2>Ordem da busca</h2>
        <p>
          A busca mostra primeiro até 3 anúncios com destaque (sempre identificados) e depois ordena pelo selo de verificação e pelas avaliações;
          anúncios em pausa vão para o fim. O pedido de orçamento vai primeiro para quem tem destaque na região e depois para quem recebeu menos pedidos na semana, para dividir as
          oportunidades. Nenhuma decisão sobre você é tomada só por computador: a
          aprovação de anúncios é feita por uma pessoa da equipe, e você pode pedir revisão de qualquer decisão.
        </p>
        <h2>Segurança</h2>
        <p>
          Os dados ficam em banco protegido, com acesso só pelo servidor do site, conexão criptografada (HTTPS), senhas e chaves fora do
          código e limite de tentativas contra robôs. Nenhum sistema é 100% seguro: se acontecer um incidente que possa causar risco ou dano
          relevante a você, avisaremos você e a ANPD, como manda a lei.
        </p>
        <h2>Menores de idade</h2>
        <p>O NaRota é só para maiores de 18 anos. Se soubermos de uma conta de menor, ela será apagada.</p>
        <h2>Mudanças nesta Política</h2>
        <p>
          Quando mudarmos algo importante, a versão e a data no topo mudam e avisamos no site ou por e-mail antes de valer.
        </p>
        <h2>Encarregado (DPO) e canal de atendimento</h2>
        {dpoNome && dpoEmail ? (
          <p>
            {dpoNome} · <a href={`mailto:${dpoEmail}`}>{dpoEmail}</a>
          </p>
        ) : (
          <p>
            Como agente de tratamento de pequeno porte, o NaRota está dispensado de indicar um encarregado (Resolução CD/ANPD nº 2/2022, art.
            11), mas mantém um canal para receber pedidos e reclamações sobre dados pessoais
            {contato ? (
              <>
                : <a href={`mailto:${contato}`}>{contato}</a>
              </>
            ) : (
              <>, na página <Link href="/ajuda">Ajuda e contato</Link></>
            )}
            .
          </p>
        )}
      </Texto>
    </Pagina>
  );
}
