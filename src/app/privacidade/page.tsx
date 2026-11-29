import { Pagina } from "@/components/Pagina";
import { Texto } from "@/components/Texto";

export const metadata = { title: "Política de Privacidade · NaRota" };

export default function Privacidade() {
  return (
    <Pagina titulo="Política de Privacidade" sub="Como o NaRota trata seus dados, conforme a LGPD. Rascunho para o piloto.">
      <Texto>
        <p className="!mt-0 rounded-xl bg-limao/30 p-3 text-sm font-semibold">Versão de rascunho · novembro de 2026</p>
        <h2>Dados que coletamos</h2>
        <ul>
          <li>Conta: e-mail (ou o nome e o e-mail que o Google informa, se você entrar com Google), nome público, telefone (WhatsApp) e cidade.</li>
          <li>Anúncio e vagas: categoria, descrição, cidades, dias e faixa de preço.</li>
          <li>Motorista parceiro: aplicativo em que dirige, carro e região.</li>
          <li>Verificação (opcional): foto de documento, selfie e certidão de antecedentes, só para conferência.</li>
          <li>Uso: buscas, perfis vistos, cliques no botão de WhatsApp e o código do motorista parceiro quando você chega por um QR.</li>
          <li>Avaliações e denúncias que você envia ou recebe.</li>
        </ul>
        <h2>Para que usamos</h2>
        <ul>
          <li>Mostrar seu perfil ou vaga e permitir que as pessoas te chamem.</li>
          <li>Perguntar se o serviço fechou e liberar avaliações.</li>
          <li>Prevenir golpes, perfis falsos e abusos.</li>
          <li>Medir quantas visitas e cadastros vieram de cada motorista parceiro, de forma agregada.</li>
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
        <h2>Inteligência artificial</h2>
        <p>
          O texto ou áudio que você envia para montar o perfil é processado por um provedor de IA apenas para organizar as informações.
          Você revisa tudo antes de publicar.
        </p>
        <h2>Seus direitos</h2>
        <p>
          Você pode ver, corrigir, baixar e apagar seus dados, esconder seu perfil a qualquer momento e retirar consentimentos. Peça pelo
          canal de contato.
        </p>
        <h2>Por quanto tempo guardamos</h2>
        <p>
          Enquanto sua conta estiver ativa. Ao apagar a conta, removemos o perfil na hora e os demais dados em até 30 dias, exceto o que a lei
          obrigar a guardar.
        </p>
        <h2>Encarregado (DPO)</h2>
        <p>O nome e o contato do encarregado serão publicados aqui antes do lançamento.</p>
      </Texto>
    </Pagina>
  );
}
