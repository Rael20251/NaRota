import { categorias, MAIS_PROCURADAS, regioesComPiloto } from "@/lib/catalogo";

/** <option>s de profissão, em ordem alfabética com "Outros" no fim. */
export function OpcoesCategoria() {
  const lista = [...categorias].sort((a, b) => (a.slug === "outros" ? 1 : b.slug === "outros" ? -1 : a.nome.localeCompare(b.nome, "pt-BR")));
  return (
    <>
      {lista.map((c) => (
        <option key={c.slug} value={c.slug}>{c.nome}</option>
      ))}
    </>
  );
}

/** <option>s de cidade: "Mais procuradas" (piloto) no topo, depois Plano Piloto, demais RAs e Entorno. */
export function OpcoesRegiao() {
  return (
    <>
      {regioesComPiloto.map((g) => (
        <optgroup key={g.grupo} label={g.grupo}>
          {(g.grupo === MAIS_PROCURADAS ? g.regioes : [...g.regioes].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))).map((r) => (
            <option key={r.slug} value={r.slug}>{r.nome}</option>
          ))}
        </optgroup>
      ))}
    </>
  );
}
