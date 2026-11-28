import { Admin } from "@/components/Admin";
import { Pagina } from "@/components/Pagina";
import { filaModeracao, resumoAdmin } from "@/lib/repo";

export const metadata = { title: "Administração · NaRota", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [fila, numeros] = await Promise.all([filaModeracao(), resumoAdmin()]);
  return (
    <Pagina
      titulo="Administração"
      sub={
        fila
          ? "Aprovar perfis e vagas e tratar denúncias. Só aparece na busca o que for aprovado aqui."
          : "Aprovar perfis e vagas, conferir documentos e tratar denúncias. Demonstração: nada aqui é salvo."
      }
    >
      <Admin fila={fila ?? undefined} numeros={numeros ?? undefined} />
    </Pagina>
  );
}
