import { Admin } from "@/components/Admin";
import { Pagina } from "@/components/Pagina";

export const metadata = { title: "Administração · NaRota", robots: { index: false } };

export default function AdminPage() {
  return (
    <Pagina titulo="Administração" sub="Aprovar perfis e vagas, conferir documentos e tratar denúncias. Na versão real, só a equipe acessa.">
      <Admin />
    </Pagina>
  );
}
