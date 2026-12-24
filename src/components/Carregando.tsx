import { BarraInferior } from "./BarraInferior";
import { Cabecalho, estaLogado, LARGURAS, type Largura } from "./Pagina";

const Linha = ({ className }: { className: string }) => <div className={`esqueleto ${className}`} />;

/** Mesma forma do que vai chegar: cartões de uma lista, campos de um formulário ou blocos de painel. */
function Forma({ forma }: { forma: "lista" | "formulario" | "painel" }) {
  if (forma === "formulario")
    return (
      <div className="grid gap-5 rounded-3xl bg-white p-5 shadow-leve">
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid gap-2">
            <Linha className="h-4 w-1/3" />
            <Linha className="h-12 w-full rounded-2xl" />
          </div>
        ))}
        <Linha className="h-12 w-full rounded-full" />
      </div>
    );
  if (forma === "painel")
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid gap-3 rounded-3xl bg-white p-5 shadow-leve">
            <Linha className="h-5 w-1/2" />
            <Linha className="h-4 w-4/5" />
            <Linha className="h-4 w-2/3" />
          </div>
        ))}
      </div>
    );
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex gap-4 rounded-3xl bg-white p-4 shadow-leve">
          <Linha className="h-16 w-16 rounded-2xl" />
          <div className="grid flex-1 content-center gap-2">
            <Linha className="h-3.5 w-1/2" />
            <Linha className="h-3 w-4/5" />
            <Linha className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Tela que aparece no instante do toque, enquanto o servidor responde. O navegador já a deixa guardada antes do toque.
 * Cabeçalho, título e barra de baixo são os de verdade, no mesmo lugar da página pronta: só o miolo é preenchido depois.
 */
export async function Carregando({ titulo, sub, forma = "lista", coluna = "larga", busca = false }: { titulo?: string; sub?: string; forma?: "lista" | "formulario" | "painel"; coluna?: Largura; busca?: boolean }) {
  const logado = await estaLogado();
  const largura = LARGURAS[coluna];
  return (
    <div className="min-h-screen" aria-busy="true">
      <Cabecalho logado={logado} />
      <p role="status" className="sr-only">Carregando…</p>
      <div style={{ background: "radial-gradient(70% 90% at 50% 0%, #F1FBD3 0%, #FFFFFF 70%)" }}>
        <div className={`mx-auto ${largura} px-4 pb-6 pt-10 text-center sm:pb-8 sm:pt-16`}>
          {titulo ? <p className="titulo-pagina text-balance">{titulo}</p> : <Linha className="mx-auto h-9 w-3/5 max-w-sm rounded-2xl sm:h-14" />}
          {sub && <p className="mx-auto mt-3 max-w-2xl text-base text-grafite/60 sm:text-lg">{sub}</p>}
        </div>
      </div>
      <div className={`mx-auto ${largura} px-4 pb-24 pt-6`} aria-hidden="true">
        {busca && (
          <div className="mb-6">
            <Linha className="h-14 w-full rounded-3xl" />
            <div className="mt-3 flex gap-2">
              <Linha className="h-9 w-24 rounded-full" />
              <Linha className="h-9 w-32 rounded-full" />
              <Linha className="h-9 w-24 rounded-full" />
            </div>
          </div>
        )}
        <Forma forma={forma} />
      </div>
      <BarraInferior logado={logado} />
    </div>
  );
}
