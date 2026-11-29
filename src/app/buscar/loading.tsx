/** Enquanto a busca carrega (internet fraca), mostra formas cinzas no lugar dos cartões. */
export default function Carregando() {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-24" aria-busy="true" aria-label="Carregando profissionais">
      <div className="esqueleto h-14 w-full rounded-3xl" />
      <div className="mt-3 flex gap-2">
        {[24, 28, 32].map((w) => (
          <div key={w} className="esqueleto h-9 rounded-full" style={{ width: `${w * 4}px` }} />
        ))}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex gap-4 rounded-3xl bg-white p-4 shadow-leve">
            <div className="esqueleto h-16 w-16 rounded-2xl" />
            <div className="grid flex-1 content-center gap-2">
              <div className="esqueleto h-3.5 w-1/2" />
              <div className="esqueleto h-3 w-4/5" />
              <div className="esqueleto h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
