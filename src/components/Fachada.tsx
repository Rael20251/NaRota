import { Letreiro, LetreiroTroca } from "./Letreiro";
import { cabeNoLetreiro, colunasTexto } from "@/lib/letreiro";

/** Toldo listrado com a barra em ondas. Vale como topo de qualquer cartão de loja. */
export function Toldo({ faixas = 9, className = "" }: { faixas?: number; className?: string }) {
  const L = 20;
  return (
    <svg viewBox={`0 0 ${faixas * L} 34`} preserveAspectRatio="none" className={className} aria-hidden="true">
      {Array.from({ length: faixas }, (_, i) => {
        const x = i * L;
        return <path key={i} d={`M${x} 0h${L}v24a${L / 2} 9 0 0 1 -${L} 0z`} fill={i % 2 ? "#FFFFFF" : "#C6F432"} />;
      })}
      {/* Sombra leve onde o pano dobra. */}
      <rect width={faixas * L} height="5" fill="#0E0F12" opacity=".08" />
      <path d={Array.from({ length: faixas }, (_, i) => `M${i * L} 24a${L / 2} 9 0 0 0 ${L} 0`).join("")} fill="none" stroke="#0E0F12" strokeOpacity=".1" strokeWidth=".8" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Placa da loja: o nome no letreiro de pontos. Nome comprido demais para ler fica de fora (o título da página já diz). */
export function PlacaLoja({ nome, className = "" }: { nome: string; className?: string }) {
  if (!cabeNoLetreiro(nome)) return null;
  return <Letreiro colunas={colunasTexto(nome)} acende className={className} />;
}

/** A loja da página /lojas: fachada desenhada, com o letreiro trocando de ramo e o cartaz do NaRota na porta. Só visual. */
export function Fachada({ className = "" }: { className?: string }) {
  return (
    <div className={`relative mx-auto w-full max-w-lg ${className}`} aria-hidden="true">
      <div className="absolute inset-x-[4%] bottom-0 h-6 rounded-[50%] bg-grafite/15 blur-xl" />
      <div className="relative px-[3%]">
        <div className="relative z-10 mx-auto w-[74%]"><LetreiroTroca textos={["TINTAS", "FERRAGENS", "PET SHOP", "JARDIM"]} className="block h-auto w-full drop-shadow-xl" /></div>
        <div className="-mt-3 overflow-hidden rounded-t-[22px] bg-white ring-1 ring-linha">
          <div className="h-8 bg-nevoa sm:h-10" />
          <svg viewBox="0 0 360 150" className="block h-auto w-full">
            <rect width="360" height="150" fill="#FBFCF7" />
            {/* Vitrine com prateleiras: latas, caixas e um vaso. */}
            <rect x="20" y="18" width="196" height="112" rx="10" fill="#E9F3F6" />
            <path d="M20 118 L92 18 H128 L42 130 H30 a10 10 0 0 1 -10 -10z" fill="#fff" opacity=".55" />
            <rect x="28" y="70" width="180" height="4" rx="2" fill="#C9D3C0" />
            <rect x="28" y="122" width="180" height="4" rx="2" fill="#C9D3C0" />
            {[["#FF9F87", 36], ["#C6F432", 62], ["#8CC4F0", 88]].map(([c, x]) => (
              <g key={x as number}>
                <path d={`M${x} 50a9 7 0 0 1 18 0`} fill="none" stroke="#8A9180" strokeWidth="1.4" />
                <rect x={x} y="50" width="18" height="20" rx="2.5" fill="#fff" stroke="#D9DED0" />
                <rect x={x} y="55" width="18" height="9" fill={c as string} />
              </g>
            ))}
            <rect x="124" y="46" width="30" height="24" rx="2.5" fill="#F0D9BD" /><path d="M136 46h6v9h-6z" fill="#D9BC95" />
            <rect x="160" y="54" width="22" height="16" rx="2.5" fill="#F0D9BD" /><path d="M168 54h5v6h-5z" fill="#D9BC95" />
            <path d="M190 58h12l-2 12h-8z" fill="#E08E5B" /><path d="M196 58c-7-2-8-9-6-13 5 1 7 6 6 13zm0 0c6-2 8-8 7-12-5 1-8 6-7 12z" fill="#7FA300" />
            <rect x="36" y="88" width="34" height="34" rx="3" fill="#0E0F12" /><path d="M53 95v20M43 105h20" stroke="#C6F432" strokeWidth="4" strokeLinecap="round" />
            <rect x="78" y="98" width="44" height="24" rx="3" fill="#FFE1D9" /><rect x="78" y="106" width="44" height="6" fill="#FF9F87" />
            <path d="M132 122l6-32h10l6 32z" fill="#8CC4F0" /><rect x="136" y="84" width="14" height="7" rx="2" fill="#4B8FC4" />
            <rect x="164" y="92" width="36" height="30" rx="3" fill="#DDF3EC" /><circle cx="182" cy="107" r="8" fill="#fff" /><circle cx="182" cy="107" r="3.5" fill="#3BB68A" />
            {/* Porta com o cartaz do QR. */}
            <rect x="236" y="18" width="104" height="132" rx="10" fill="#22252B" />
            <rect x="244" y="26" width="88" height="124" rx="6" fill="#DDEBEE" />
            <path d="M244 118 L300 26 H322 L250 144 H244z" fill="#fff" opacity=".5" />
            <rect x="322" y="82" width="4" height="26" rx="2" fill="#0E0F12" />
            <g transform="translate(262 40)">
              <rect width="42" height="54" rx="5" fill="#fff" />
              <rect x="5" y="5" width="22" height="4" rx="2" fill="#0E0F12" />
              <rect x="4" y="15" width="34" height="34" rx="4" fill="#C6F432" />
              <path d="M9 20h9v9h-9zM24 20h9v9h-9zM9 35h9v9h-9zM24 35h4v4h-4zM29 40h4v4h-4zM20 30h3v3h-3z" fill="#0E0F12" />
              <path d="M12 23h3v3h-3zM27 23h3v3h-3zM12 38h3v3h-3z" fill="#C6F432" />
            </g>
            <g transform="translate(262 106)"><rect width="42" height="15" rx="7.5" fill="#0E0F12" /><text x="21" y="10.6" textAnchor="middle" fontSize="8" fontWeight="800" fill="#C6F432" fontFamily="var(--fonte-titulo), sans-serif">ABERTO</text></g>
          </svg>
        </div>
        <Toldo className="absolute inset-x-0 top-[calc(74%*13/57+0.35rem)] h-10 w-full drop-shadow-md sm:h-14" />
      </div>
      <div className="relative h-2.5 rounded-full bg-[#DDE2D3]" />
    </div>
  );
}
