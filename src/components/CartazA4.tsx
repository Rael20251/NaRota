import { BotaoImprimir } from "./BotaoImprimir";
import { Logo } from "./Logo";
import { qrSvg, SITE_URL } from "@/lib/site";

/**
 * Cartaz A4 com QR. Na tela do celular a folha encolhe pela largura (unidade cqw); no papel sai do tamanho certo.
 * `caminho` é a página que o QR abre, já com a etiqueta de origem.
 */
export async function CartazA4({
  titulo, texto, passos, caminho, rodape, voltar,
}: {
  titulo: string; texto: string; passos: string[]; caminho: string; rodape?: { rotulo: string; nome: string }; voltar: { href: string; t: string };
}) {
  const svg = await qrSvg(`${SITE_URL}${caminho}`);
  return (
    <main className="min-h-screen bg-nevoa p-4 print:bg-white print:p-0">
      <style>{"@page { size: A4 portrait; margin: 0 }"}</style>
      <div className="mx-auto mb-4 flex max-w-[21cm] items-center justify-between print:hidden">
        <a href={voltar.href} className="text-sm font-semibold underline">{voltar.t}</a>
        <BotaoImprimir />
      </div>
      <div className="mx-auto w-full max-w-[21cm] [container-type:inline-size] print:w-[21cm]">
        <section className="flex aspect-[210/296] w-full flex-col overflow-hidden bg-white p-[7cqw] text-grafite shadow-xl [print-color-adjust:exact] print:shadow-none">
          <Logo claro={false} />
          <h1 className="mt-[8cqw] text-balance font-titulo text-[9.4cqw] font-extrabold leading-[1.02] tracking-tight">{titulo}</h1>
          <p className="mt-[3cqw] text-[3.6cqw] leading-snug text-grafite/70">{texto}</p>
          <div className="mt-auto flex items-center gap-[5cqw] rounded-[5cqw] bg-limao p-[4cqw]">
            <div className="w-[36cqw] shrink-0 rounded-[3cqw] bg-white p-[2cqw] [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
            <ol className="space-y-[2.5cqw] text-[3.7cqw] font-bold leading-tight">
              {passos.map((p, i) => (
                <li key={p} className="flex items-start gap-[2cqw]">
                  <span className="grid h-[5.5cqw] w-[5.5cqw] shrink-0 place-items-center rounded-full bg-grafite text-[3cqw] text-limao">{i + 1}</span>{p}
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-[5cqw] flex items-end justify-between gap-[4cqw] text-[2.6cqw] text-grafite/70">
            {rodape ? <p>{rodape.rotulo}<br /><b className="text-[3.8cqw] text-grafite">{rodape.nome}</b></p> : <p>Brasília, DF e Entorno</p>}
            <p className="text-right">{SITE_URL.replace(/^https?:\/\//, "")}</p>
          </div>
        </section>
      </div>
    </main>
  );
}

export const PASSOS_CLIENTE = ["Aponte a câmera do celular", "Escolha o profissional", "Chame no WhatsApp"];
export const PASSOS_PROFISSIONAL = ["Aponte a câmera do celular", "Faça seu anúncio grátis", "Receba clientes no WhatsApp"];
