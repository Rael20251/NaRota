import { Pagina } from "@/components/Pagina";
import Link from "next/link";
import { Texto } from "@/components/Texto";
import { canaisSuporte } from "@/lib/suporte";

export const metadata = { title: "Política de Privacidade · NaRota" };

export default function Privacidade() {
  const canais = canaisSuporte();
  // Encarregado (DPO): definido na Vercel. Sem os dados, o texto avisa que serão publicados.
  const dpoNome = process.env.ENCARREGADO_NOME?.trim();
  const dpoEmail = process.env.ENCARREGADO_EMAIL?.trim();
  return (
    <Pagina titulo="Política de Privacidade" sub="Como o NaRota trata seus dados, conforme a LGPD. Rascunho para o piloto.">
      <Texto>
        <p className="!mt-0 rounded-xl bg-limao-claro p-3 text-sm font-semibold">Versão de rascunho · dezembro de 2026</p>
        <h2>Dados que coletamos</h2>
        <ul>
          <li>Conta: e-mail (ou o nome e o e-mail que o Google informa, se você entrar com Google), nome público, telefone (WhatsApp) e cidade.</li>
          <li>Anúncio e vagas: categoria, descrição, cidades, dias e faixa de preço.</li>
          <li>Motorista parceiro: aplicativo em que dirige, carro e região.</li>
          <li>Selo de identidade (opcional): foto de um documento com foto e uma selfie segurando o documento. Ficam num armazenamento privado, só a equipe vê, por links que expiram em minutos, e são apagadas logo depois da conferência. Guardamos só o resultado (aprovado ou não) e a data.</li>
          <li>
            Uso: cliques no botão de WhatsApp (para registrar o pedido de contato) e um resumo do endereço IP (não dá para recuperar o IP)
            para barrar robôs e leituras repetidas do QR, apagado em até 1 dia.
          </li>
          <li>
            QR do motorista parceiro: quando você lê o QR no carro, o código do motorista fica guardado num cookie por 30 dias e contamos
            a leitura (e se foi a primeira vez neste aparelho). Se você criar conta ou anunciar nesse período, isso conta para o motorista.
            O motorista vê só números (leituras, pessoas novas, contas, anúncios e contatos), nunca seu nome, telefone ou e-mail.
          </li>
          <li>Indicação de profissional: o nome, o WhatsApp e a profissão de quem foi indicado, e o nome de quem indicou. Usamos o WhatsApp só para um convite e apagamos a indicação depois de 60 dias.</li>
          <li>Buscas: quantas buscas houve por profissão e cidade em cada dia, sem identificar quem buscou.</li>
          <li>Agenda do profissional (opcional): os compromissos que você mesmo anota, visíveis só para você.</li>
          <li>Destaque pago: e-mail, produto e valor, enviados ao Mercado Pago para gerar o Pix. O NaRota não vê dados do seu banco.</li>
          <li>Alertas de busca (opcional, com seu consentimento): e-mail e os filtros escolhidos. Cada e-mail traz um link para cancelar.</li>
          <li>
            Confirmação do WhatsApp: o número confirmado e um resumo do código (o código em si não fica guardado). Mensagens enviadas pelo
            NaRota (código e “Fechou?”) ficam registradas para conferir falhas.
          </li>
          <li>
            “Fechou?” pelo WhatsApp: quem publicou recebe a pergunta no número do anúncio. Quem chamou só recebe se deixar o número e
            aceitar; esse número não aparece para ninguém.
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
          <li>Não exibimos seu telefone escrito no perfil; o contato abre pelo botão.</li>
          <li>Documentos de verificação não ficam públicos e são apagados depois da conferência.</li>
        </ul>
        <h2>Cookies e dados guardados no seu aparelho</h2>
        <ul>
          <li>Login: cookies do Supabase Auth que mantêm você conectado. Saem quando você clica em “Sair”.</li>
          <li>Origem: o código do motorista do QR (narota_origem) e o do colega que indicou (narota_convite), por 30 dias.</li>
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
          <li>Mercado Pago: pagamento do destaque por Pix.</li>
          <li>Meta (WhatsApp): mensagens automáticas, quando ligadas.</li>
        </ul>
        <p>
          Algumas dessas empresas podem processar dados fora do Brasil. Nesses casos, a transferência segue as regras da LGPD (art. 33),
          com as garantias contratuais oferecidas por elas.
        </p>
        <h2>Bases legais</h2>
        <p>
          Execução do serviço que você pediu (publicar perfil ou vaga), legítimo interesse (segurança e prevenção de fraude) e
          consentimento (verificação de documentos e comunicações opcionais).
        </p>
        <h2>WhatsApp</h2>
        <p>
          As mensagens automáticas são enviadas pela plataforma oficial do WhatsApp (Meta), que recebe o número e o texto da mensagem
          só para entregá-la.
        </p>
        <h2>Seus direitos</h2>
        <p>
          Você pode ver, corrigir, baixar e apagar seus dados, apagar seu anúncio a qualquer momento e retirar consentimentos. Com conta,
          faça isso em “Minha conta”; sem conta, peça pelos canais em <Link href="/ajuda">Ajuda e contato</Link>
          {canais.email ? ` ou pelo e-mail ${canais.email}` : ""}. Alertas de busca são cancelados pelo link do próprio e-mail. Se achar que seus dados foram mal usados, você também pode
          reclamar na Autoridade Nacional de Proteção de Dados (ANPD), em gov.br/anpd.
        </p>
        <h2>Por quanto tempo guardamos</h2>
        <p>
          Enquanto sua conta estiver ativa. Ao apagar a conta, removemos na hora o perfil, as fotos, as vagas, a agenda, os pedidos de
          orçamento e o cadastro de motorista parceiro; o que sobrar (como registros de contato sem seu nome) em até 30 dias, exceto o que a
          lei obrigar a guardar. Os números de indicação ficam só como contagem, sem identificar ninguém.
        </p>
        <h2>Encarregado (DPO)</h2>
        {dpoNome && dpoEmail ? (
          <p>
            {dpoNome} · <a href={`mailto:${dpoEmail}`}>{dpoEmail}</a>
          </p>
        ) : (
          <p>O nome e o contato do encarregado serão publicados aqui antes do lançamento.</p>
        )}
      </Texto>
    </Pagina>
  );
}
