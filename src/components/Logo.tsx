type Props = { claro?: boolean; className?: string };

/** Logo "Rota": trajeto pontilhado terminando num pin verde-limão. */
export function Logo({ claro = true, className = "" }: Props) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 150 150" className="h-8 w-8" aria-hidden="true">
        <path
          d="M10 136 C 40 136, 40 96, 70 96 S 100 56, 104 46"
          fill="none"
          stroke={claro ? "#FFFFFF" : "#0E0F12"}
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray="1 19"
        />
        <circle cx="10" cy="136" r="10" fill={claro ? "#FFFFFF" : "#0E0F12"} />
        <path d="M110 0 C129 0 144 15 144 34 C144 57 118 76 110 84 C102 76 76 57 76 34 C76 15 91 0 110 0 Z" fill="#C6F432" />
        <circle cx="110" cy="34" r="12" fill="#0E0F12" />
      </svg>
      <span className={`font-titulo text-2xl font-extrabold tracking-tight ${claro ? "text-white" : "text-grafite"}`}>
        Na<span className={claro ? "text-limao" : "text-verde"}>Rota</span>
      </span>
    </span>
  );
}
