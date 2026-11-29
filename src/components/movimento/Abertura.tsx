/**
 * Abertura da primeira visita: a rota se desenha, o pino cai e o nome sobe letra por letra.
 * Dura menos de 2,5 s, aparece uma vez por sessão e some sozinha (é CSS puro, não depende do JS).
 */
export function Abertura() {
  const nome = "NaRota".split("");
  return (
    <>
      <div id="abertura" className="abertura" aria-hidden="true" suppressHydrationWarning>
        <div className="flex flex-col items-center gap-5">
          <svg viewBox="0 0 150 150" className="h-24 w-24">
            <path className="rota" d="M10 136 C 40 136, 40 96, 70 96 S 100 56, 104 46" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" />
            <g className="pino">
              <path d="M110 0 C129 0 144 15 144 34 C144 57 118 76 110 84 C102 76 76 57 76 34 C76 15 91 0 110 0 Z" fill="#C6F432" />
              <circle cx="110" cy="34" r="12" fill="#0E0F12" />
            </g>
          </svg>
          <span className="flex overflow-hidden font-titulo text-5xl font-extrabold tracking-tight">
            {nome.map((l, i) => (
              <span key={i} className={`letra ${i >= 2 ? "text-limao" : ""}`} style={{ "--i": i } as React.CSSProperties}>{l}</span>
            ))}
          </span>
        </div>
      </div>
      <script
        dangerouslySetInnerHTML={{
          __html: `try{var a=document.getElementById("abertura");if(sessionStorage.getItem("narota:abriu"))a.style.display="none";else sessionStorage.setItem("narota:abriu","1")}catch(e){}`,
        }}
      />
    </>
  );
}
