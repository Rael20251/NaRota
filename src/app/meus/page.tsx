import { MeusProfissionais } from "@/components/MeusProfissionais";
import { Pagina } from "@/components/Pagina";

export const metadata = { title: "Meus profissionais · NaRota", robots: { index: false } };

export default function Meus() {
  return (
    <Pagina titulo="Meus profissionais" sub="Quem você salvou e quem você já chamou. Chame de novo com um toque.">
      <MeusProfissionais />
    </Pagina>
  );
}
