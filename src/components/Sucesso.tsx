/** Selo de sucesso: o "check" é desenhado num traço rápido (sem animação para quem prefere menos movimento). */
export function Sucesso() {
  return (
    <span className="mx-auto grid h-20 w-20 animate-entra place-items-center rounded-[28px] bg-limao">
      <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="#0E0F12" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" strokeDasharray="48" className="animate-traco" />
      </svg>
    </span>
  );
}
