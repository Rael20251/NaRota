import { Palco } from "./Cenas";
import { Avatar, Etiqueta } from "./ui";

/** O que o destaque faz: seu cartão sai do meio da lista e sobe para o topo. */
export function CenaDestaque() {
  const outros = ["Ana Paula", "João Lima", "Rita Souza"];
  return (
    <Palco className="mx-auto max-w-md !pt-5">
      <p className="mb-3 text-xs font-semibold text-grafite/60">Eletricista · Asa Sul</p>
      <div className="relative h-[17.5rem]">
        <div className="cena-sobe-topo absolute inset-x-0 top-0 z-10 flex h-16 items-center gap-3 rounded-2xl bg-white px-3 shadow-flutua ring-2 ring-limao">
          <span className="[&>span]:h-10 [&>span]:w-10 [&>span]:rounded-xl [&>span]:text-sm"><Avatar nome="Você" /></span>
          <span className="text-sm font-bold">Seu anúncio<span className="block text-xs font-normal text-grafite/60">Trocar tomada, chuveiro</span></span>
          <span className="cena-carimbo ml-auto" style={{ "--i": 11 } as React.CSSProperties}><Etiqueta>Destaque</Etiqueta></span>
        </div>
        {outros.map((n, i) => (
          <div key={n} className="cena-desce absolute inset-x-0 flex h-16 items-center gap-3 rounded-2xl bg-white px-3 shadow-leve" style={{ top: `${(i + 1) * 4.5}rem` }}>
            <span className="[&>span]:h-10 [&>span]:w-10 [&>span]:rounded-xl [&>span]:text-sm"><Avatar nome={n} /></span>
            <span className="grid flex-1 gap-1.5"><span className="h-2.5 w-24 rounded bg-linha" /><span className="h-2 w-32 rounded bg-nevoa" /></span>
          </div>
        ))}
      </div>
    </Palco>
  );
}
