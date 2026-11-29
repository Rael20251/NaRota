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
        <p className="!mt-0 rounded-xl bg-limao/30 p-3 text-sm font-semibold">Versão de rascunho · novembro de 2026</p>
        <h2>Dados que coletamos</h2>
        <ul>
          <li>Conta: e-mail (ou o nome e o e-mail que o Google informa, se você entrar com Google), nome público, telefone (WhatsApp) e cidade.</li>
          <li>Anúncio e vagas: categoria, descrição, cidades, dias e faixa de preço.</li>
          <li>Motorista parceiro: aplicativo em que dirige, carro e região.</li>
          <li>Verificação de documentos: o site ainda não recebe documentos. Quando receber, serão usados só para conferência.</li>
          <li>
            Uso: cliques no botão de WhatsApp (para registrar o pedido de contato), o código do motorista parceiro quando você chega por um
            QR e um resumo do endereço IP (não dá para recuperar o IP) para barrar robôs, apagado em até 1 dia.
          </li>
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
          <li>Mandar avisos sobre o que você fez no site (anúncio aprovado, pedido de orçamento, vaga nova na sua área, lembrete da véspera, resumo da semana). Dá para desligar em Minha conta.</li>
        </ul>
        <h2>O que não fazemos</h2>
        <ul>
          <li>Não vendemos seus dados.</li>
          <li>Não mostramos endereço residencial; só a cidade ou região administrativa.</li>
          <li>Não exibimos seu telefone escrito no perfil; o contato abre pelo botão.</li>
          <li>Documentos de verificação não ficam públicos e são apagados depois da conferência.</li>
        </ul>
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
        <h2>Inteligência artificial</h2>
        <p>
          O texto ou áudio que você envia para montar o perfil é processado por um provedor de IA apenas para organizar as informações.
          Você revisa tudo antes de publicar.
        </p>
        <h2>Seus direitos</h2>
        <p>
          Você pode ver, corrigir, baixar e apagar seus dados, apagar seu anúncio a qualquer momento e retirar consentimentos. Com conta,
          faça isso em “Minha conta”; sem conta, peça pelos canais em <Link href="/ajuda">Ajuda e contato</Link>
          {canais.email ? ` ou pelo e-mail ${canais.email}` : ""}. Alertas de busca são cancelados pelo link do próprio e-mail.
        </p>
        <h2>Por quanto tempo guardamos</h2>
        <p>
          Enquanto sua conta estiver ativa. Ao apagar a conta, removemos o perfil na hora e os demais dados em até 30 dias, exceto o que a lei
          obrigar a guardar.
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
