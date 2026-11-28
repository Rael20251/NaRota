import { Pagina } from "@/components/Pagina";
import { PublicarVaga } from "@/components/PublicarVaga";

export const metadata = { title: "Publicar diária ou vaga · NaRota" };

export default function Contratar() {
  return (
    <Pagina titulo="Publique uma diária ou vaga" sub="Grátis. Os interessados te chamam direto no WhatsApp.">
      <PublicarVaga />
    </Pagina>
  );
}
