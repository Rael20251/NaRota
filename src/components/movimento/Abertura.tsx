import { CORES, colunasNome } from "@/lib/letreiro";

/**
 * Abertura da primeira visita: o letreiro NAROTA acende coluna por coluna, como o painel do ônibus.
 * Dura menos de 2,5 s, aparece uma vez por sessão e some sozinha (é CSS puro, não depende do JS).
 */
export function Abertura() {
  const cols = colunasNome();
  const W = cols.length + 4;
  return (
    <>
      <div id="abertura" className="abertura" aria-hidden="true" suppressHydrationWarning>
        <svg viewBox={`0 0 ${W} 11`} className="w-[min(80vw,30rem)]">
          <rect width={W} height="11" rx="1.6" fill={CORES.caixa} />
          <rect x=".2" y=".2" width={W - 0.4} height="10.6" rx="1.45" fill="none" stroke={CORES.bordaEscuro} strokeWidth=".16" />
          {cols.map((c, x) =>
            c.bits.map((b, y) => (
              <g key={`${x}-${y}`}>
                <circle cx={x + 2.5} cy={y + 2.5} r=".37" fill={CORES.apagado} />
                {b && <circle className="aceso" cx={x + 2.5} cy={y + 2.5} r=".37" fill={c.cor} style={{ "--c": x } as React.CSSProperties} />}
              </g>
            )),
          )}
        </svg>
      </div>
      <script
        dangerouslySetInnerHTML={{
          __html: `try{var a=document.getElementById("abertura");if(sessionStorage.getItem("narota:abriu"))a.style.display="none";else{sessionStorage.setItem("narota:abriu","1");document.documentElement.classList.add("abrindo")}}catch(e){}`,
        }}
      />
    </>
  );
}
