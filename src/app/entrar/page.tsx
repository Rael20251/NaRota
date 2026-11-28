import { Entrar } from "@/components/Entrar";
import { Pagina } from "@/components/Pagina";

export const metadata = { title: "Entrar · NaRota" };

export default function EntrarPage() {
  return (
    <Pagina titulo="Entrar" sub="Para publicar perfil ou vaga, avaliar e acompanhar seus contatos.">
      <Entrar />
    </Pagina>
  );
}
