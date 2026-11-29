import Link from "next/link";
import { Pagina } from "@/components/Pagina";
import { Texto } from "@/components/Texto";

export const metadata = { title: "Termos de Uso · NaRota" };

export default function Termos() {
  return (
    <Pagina titulo="Termos de Uso" sub="Rascunho para o piloto. Será revisado por um advogado antes do lançamento.">
      <Texto>
        <p className="!mt-0 rounded-xl bg-limao/30 p-3 text-sm font-semibold">Versão de rascunho · novembro de 2026</p>
        <h2>1. O que é o NaRota</h2>
        <p>
          O NaRota é um site de classificados que ajuda pessoas do Distrito Federal e do Entorno a encontrar quem faz serviços e oportunidades de trabalho. Ele
          mostra perfis e vagas e permite iniciar uma conversa pelo WhatsApp.
        </p>
        <h2>2. O que o NaRota não é</h2>
        <ul>
          <li>Não é empregador, agência de empregos nem parte do serviço combinado.</li>
          <li>Não define preços, horários, regras de trabalho nem exige exclusividade de ninguém.</li>
          <li>Não intermedeia pagamentos dos serviços. O pagamento é combinado e feito diretamente entre as partes.</li>
          <li>Não garante contratação, resultado ou qualidade do serviço.</li>
        </ul>
        <h2>3. Cadastro</h2>
        <ul>
          <li>Você precisa ter 18 anos ou mais e informar dados verdadeiros.</li>
          <li>O perfil pode ser montado com ajuda de IA, mas você revisa e é responsável pelo que publica.</li>
          <li>Não informe formação, registro ou experiência que você não tem.</li>
          <li>Profissões regulamentadas (por exemplo, saúde) só podem anunciar com registro válido e seguindo as regras do conselho.</li>
        </ul>
        <h2>4. O que é proibido</h2>
        <ul>
          <li>Perfis ou vagas falsos, golpes, cobrança de quem procura trabalho.</li>
          <li>Discriminação, assédio, ofensas ou conteúdo ilegal.</li>
          <li>Anunciar trabalho em condições ilegais ou degradantes.</li>
          <li>Copiar dados de outros usuários ou usar robôs para coletar contatos.</li>
        </ul>
        <h2>5. Avaliações</h2>
        <p>
          Só pode avaliar quem confirmou que o serviço foi contratado. As avaliações passam por moderação e ficam ocultas até as duas partes
          avaliarem ou até 14 dias. Quem foi avaliado pode contestar uma avaliação pelo link “Contestar” ao lado dela; a equipe analisa.
          Avaliações com ofensas, dados pessoais ou acusações sem relação com o serviço são removidas.
        </p>
        <h2>6. Destaque pago</h2>
        <p>
          O destaque é opcional, pago de forma avulsa e sempre identificado como Patrocinado. Ele não altera avaliações e não esconde outros
          perfis. O cadastro, a busca e o contato são gratuitos.
        </p>
        <h2>7. Selos de verificação</h2>
        <p>
          Cada selo diz exatamente o que foi conferido (telefone, documento, certidão). O selo não é garantia sobre a pessoa nem sobre o
          serviço.
        </p>
        <h2>8. Moderação</h2>
        <p>
          O NaRota pode revisar, ocultar ou remover perfis, vagas e avaliações que descumpram estes termos, e suspender contas. Você pode
          pedir revisão da decisão pelo canal de contato.
        </p>
        <h2>9. Contato</h2>
        <p>
          Dúvidas, denúncias e pedidos: pelo botão de denúncia em cada perfil ou vaga, ou pelos canais da página{" "}
          <Link href="/ajuda">Ajuda e contato</Link>.
        </p>
      </Texto>
    </Pagina>
  );
}
