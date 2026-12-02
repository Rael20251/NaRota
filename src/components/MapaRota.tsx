import { MapPin } from "lucide-react";
import { visual } from "@/components/Profissao";

/**
 * Mapa do Distrito Federal no lado direito do topo (só no computador).
 * Contorno real do DF (malha do IBGE, via github.com/tbrugz/geodata-br), com as cidades
 * no lugar certo (latitude/longitude) e o Lago Paranoá aproximado.
 * A rota da marca liga Gama → Águas Claras → Asa Sul → Asa Norte → Sobradinho → Planaltina.
 * Sem perfis de exemplo, para não parecer anúncio falso.
 */
const LARGURA = 1000;
const ALTURA = 585.6;
const CONTORNO_DF = "M891.6 51.0 L894.6 50.3 L899.2 49.1 L904.8 52.6 L908.2 55.1 L906.5 58.4 L909.4 61.3 L913.4 63.5 L916.5 69.2 L919.1 70.9 L925.4 70.9 L927.2 77.6 L929.7 80.3 L932.6 82.5 L937.1 83.9 L940.7 82.8 L944.3 82.6 L948.1 84.9 L953.6 83.6 L959.7 84.6 L963.1 86.5 L973.5 92.3 L977.6 92.1 L980.8 94.2 L984.1 91.7 L989.5 93.7 L990.9 97.3 L992.2 100.1 L985.4 103.8 L984.5 109.5 L982.2 116.3 L980.2 119.3 L978.0 127.1 L977.9 131.1 L975.6 134.3 L974.6 137.8 L977.3 142.3 L977.1 145.9 L978.7 151.7 L978.6 154.9 L981.1 156.7 L981.1 161.2 L978.6 165.4 L980.9 169.6 L981.2 172.8 L979.4 175.2 L980.3 179.8 L980.9 184.1 L979.1 189.6 L976.5 191.8 L978.7 196.2 L979.8 199.3 L986.2 199.7 L990.6 201.5 L992.9 205.7 L995.8 207.4 L994.0 211.4 L994.0 215.7 L995.8 219.8 L993.9 223.2 L993.0 228.2 L989.4 230.7 L988.1 233.7 L990.0 237.5 L990.1 241.1 L988.9 245.0 L991.1 247.3 L992.3 250.5 L995.2 252.6 L994.8 256.8 L994.6 260.2 L991.4 260.8 L990.8 263.9 L989.7 267.5 L986.0 269.4 L988.0 272.6 L985.2 273.8 L983.5 276.8 L982.2 280.0 L979.1 283.7 L980.6 286.6 L978.6 290.5 L977.9 296.5 L973.4 297.6 L972.4 301.8 L968.5 308.6 L969.4 311.7 L966.5 313.3 L962.8 316.1 L961.7 321.4 L958.8 322.3 L960.4 326.7 L957.8 328.4 L954.9 331.3 L953.8 334.5 L953.0 337.8 L953.4 341.9 L950.2 341.4 L947.1 340.2 L945.8 343.6 L945.6 346.7 L941.9 347.7 L942.1 351.5 L942.5 355.2 L939.6 357.1 L938.9 361.5 L938.4 368.5 L939.7 376.2 L937.7 383.4 L934.1 386.0 L937.2 387.5 L934.6 392.7 L934.1 395.7 L934.6 400.0 L932.5 403.3 L927.5 404.1 L930.7 406.3 L929.1 410.3 L930.4 414.4 L932.2 417.5 L931.1 420.9 L933.3 423.7 L934.1 428.9 L940.3 433.1 L943.4 434.0 L940.6 435.1 L941.6 439.0 L939.4 443.2 L941.3 446.7 L944.2 445.6 L947.3 450.8 L946.0 454.1 L946.3 458.1 L943.6 456.6 L943.8 460.0 L940.5 460.1 L935.2 462.4 L938.4 464.3 L936.0 466.2 L939.4 467.8 L938.7 472.2 L939.6 475.2 L937.9 479.7 L936.6 483.9 L933.3 485.1 L935.0 488.2 L930.7 490.4 L933.2 495.3 L930.6 497.1 L931.6 500.0 L928.9 502.8 L929.7 506.5 L932.8 508.2 L935.4 509.8 L932.0 511.8 L930.9 516.4 L935.4 524.9 L938.4 524.3 L937.7 530.0 L939.3 532.8 L943.0 531.4 L942.6 535.0 L945.6 536.7 L950.5 539.1 L954.6 537.5 L959.6 537.0 L960.7 540.1 L962.7 542.6 L967.1 542.5 L970.3 543.4 L967.3 546.0 L967.4 549.9 L971.4 548.5 L973.2 552.5 L977.4 553.7 L977.8 556.7 L979.4 559.6 L982.8 561.2 L983.9 558.0 L986.8 559.5 L986.4 562.5 L990.6 564.4 L989.5 567.2 L995.8 568.1 L999.2 568.9 L997.0 573.4 L999.6 575.3 L998.7 578.6 L999.4 584.3 L890.3 584.4 L684.1 584.4 L626.4 584.4 L616.7 584.4 L560.0 584.6 L482.8 584.8 L405.7 585.1 L355.4 585.2 L311.9 585.2 L258.2 585.4 L241.5 585.5 L226.6 585.5 L204.8 585.6 L145.1 585.5 L27.8 585.4 L8.2 585.3 L8.4 578.1 L9.6 575.2 L10.0 571.6 L12.2 569.2 L14.2 564.0 L15.8 561.1 L15.4 557.5 L16.7 554.4 L16.5 549.3 L15.7 546.0 L14.8 542.1 L15.3 537.4 L17.4 535.1 L18.7 532.3 L19.9 529.2 L21.5 526.1 L23.0 521.7 L23.7 517.4 L25.5 514.6 L27.3 511.7 L27.4 507.0 L28.4 502.8 L27.8 498.8 L26.6 495.7 L28.9 492.2 L30.8 489.8 L31.9 486.3 L34.8 483.1 L35.0 478.4 L35.3 475.2 L35.5 470.9 L35.4 463.5 L32.8 461.6 L30.7 458.8 L28.2 455.9 L24.8 454.8 L21.9 457.2 L19.3 459.3 L14.3 458.6 L10.6 456.9 L10.7 453.4 L10.4 448.5 L14.1 446.7 L15.6 443.7 L15.9 440.5 L16.9 436.9 L14.3 435.0 L11.6 433.2 L10.3 430.1 L10.2 426.0 L12.7 423.0 L10.6 419.9 L13.0 417.1 L10.1 415.5 L14.5 407.7 L15.0 404.0 L12.3 402.6 L10.6 398.9 L8.8 395.7 L10.1 391.9 L7.1 390.6 L7.4 387.3 L7.2 383.8 L5.5 378.2 L2.7 376.6 L3.3 372.1 L2.5 368.9 L0.6 366.3 L0.5 363.2 L0.7 358.6 L1.7 355.2 L3.7 352.3 L5.8 344.2 L9.9 337.6 L12.7 334.9 L15.8 331.5 L18.3 327.7 L21.3 326.0 L24.0 324.0 L26.8 322.4 L29.4 320.2 L32.9 320.1 L36.3 318.9 L38.6 316.8 L41.9 315.1 L44.9 316.9 L46.7 310.4 L49.7 306.0 L49.9 302.1 L53.5 300.7 L55.2 295.6 L58.2 293.8 L63.5 289.6 L65.2 286.0 L68.1 284.4 L71.3 280.1 L73.1 277.6 L75.8 274.3 L76.7 270.1 L78.4 266.3 L81.0 263.4 L82.8 256.2 L82.0 251.6 L83.6 244.4 L83.8 241.4 L83.1 238.0 L81.9 232.8 L77.0 228.4 L74.4 225.5 L70.5 220.7 L66.9 221.2 L61.8 221.9 L58.0 222.3 L54.7 221.7 L51.2 221.2 L48.4 220.0 L46.4 217.0 L47.0 210.6 L46.9 205.3 L45.9 201.9 L47.1 197.1 L47.9 193.8 L49.8 185.3 L51.5 180.7 L52.9 174.5 L53.1 171.0 L51.7 158.7 L52.6 153.9 L55.3 147.5 L59.4 141.2 L64.5 135.5 L69.6 130.0 L77.2 128.6 L83.2 128.8 L88.7 129.2 L89.2 123.3 L89.7 116.7 L88.5 0.0 L238.9 0.0 L256.4 0.0 L314.7 0.1 L443.5 0.3 L526.2 0.3 L611.3 0.4 L684.5 0.4 L779.4 0.3 L803.6 0.3 L808.2 0.2 L811.2 0.3 L888.5 0.2 L888.1 49.6 L891.6 51.0Z";
const LAGO_PARANOA = "M458.4 225.4 L433.9 249.8 L402.2 260.4 L410.4 267.8 L433.9 281.6 L437.9 308.2 L423.6 334.7 L405.3 371.9 L417.5 380.4 L441.0 355.9 L461.4 366.6 L481.9 345.3 L507.4 318.8 L515.6 308.2 L497.2 302.9 L481.9 286.9 L470.6 255.1 L470.6 231.7Z";
const ROTA = "M229.5 550.2 C235.5 518.4 239.1 394.5 265.3 359.1 C291.5 323.7 361.5 351.2 386.9 337.9 C412.3 324.6 397.2 308.7 417.5 279.5 C437.8 250.3 470.1 188.3 508.4 162.7 C546.7 137.0 624.2 131.8 647.4 125.6";

// Posições em % da caixa do mapa.
const paradas: { nome: string; slug: string; x: number; y: number; piloto?: boolean; nomeAEsquerda?: boolean }[] = [
  { nome: "Asa Sul", slug: "diarista", x: 38.7, y: 57.7, piloto: true },
  { nome: "Águas Claras", slug: "reparos", x: 26.5, y: 61.3, piloto: true, nomeAEsquerda: true },
  { nome: "Sobradinho", slug: "eletricista", x: 50.8, y: 27.8, nomeAEsquerda: true },
  { nome: "Planaltina", slug: "jardinagem", x: 64.7, y: 21.4 },
  { nome: "Gama", slug: "pintor", x: 22.9, y: 94.0 },
];
const pontos: { nome: string; x: number; y: number }[] = [
  { nome: "Asa Norte", x: 41.8, y: 47.7 },
  { nome: "Lago Sul", x: 46.1, y: 62.6 },
  { nome: "Paranoá", x: 51.8, y: 49.9 },
];

export function MapaRota({ cidades }: { cidades: number }) {
  return (
    <div aria-hidden="true" className="relative hidden w-full lg:block" data-revela data-atraso="0.5">
      <div className="relative w-full" style={{ aspectRatio: `${LARGURA} / ${ALTURA}` }}>
        <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} className="absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <pattern id="df-quadras" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M24 0H0V24" fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="1" />
            </pattern>
            <filter id="df-brilho" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="18" />
            </filter>
          </defs>
          {/* Brilho limão por trás do DF. */}
          <path d={CONTORNO_DF} fill="rgba(198,244,50,.18)" filter="url(#df-brilho)" />
          <path d={CONTORNO_DF} fill="#16181c" />
          <path d={CONTORNO_DF} fill="url(#df-quadras)" />
          <path d={CONTORNO_DF} fill="none" stroke="rgba(198,244,50,.55)" strokeWidth="2.5" strokeLinejoin="round" />
          <path d={LAGO_PARANOA} fill="rgba(120,190,230,.16)" stroke="rgba(120,190,230,.35)" strokeWidth="1.5" strokeLinejoin="round" />
          {/* A rota: trilho apagado e os pontinhos andando por cima. */}
          <path d={ROTA} fill="none" stroke="rgba(198,244,50,.22)" strokeWidth="7" strokeLinecap="round" />
          <path d={ROTA} fill="none" stroke="#C6F432" strokeWidth="4" strokeDasharray="2 14" strokeLinecap="round" className="rota-anda" />
        </svg>

        {pontos.map((p) => (
          <span key={p.nome} className="absolute flex -translate-y-1/2 items-center gap-1.5" style={{ left: `${p.x}%`, top: `${p.y}%`, marginLeft: -4 }}>
            <span className="h-2 w-2 rounded-full bg-white/60 ring-2 ring-grafite" />
            <span className="whitespace-nowrap text-[11px] font-semibold text-white/55">{p.nome}</span>
          </span>
        ))}

        {paradas.map((p, i) => {
          const { Icone, tom } = visual(p.slug);
          return (
            <div key={p.nome} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
              <span data-flutua={0.4 + (i % 3) * 0.3} className="relative flex flex-col items-center">
                <span
                  className="grid h-10 w-10 animate-entra place-items-center rounded-2xl shadow-flutua ring-2 ring-grafite"
                  style={{ background: tom, animationDelay: `${0.9 + i * 0.12}s`, transform: `rotate(${(i % 2 ? 1 : -1) * 6}deg)` }}
                >
                  <Icone className="h-5 w-5 text-grafite/80" strokeWidth={1.8} />
                </span>
                <span className={`absolute whitespace-nowrap ${p.nomeAEsquerda ? "right-full top-1/2 mr-2 -translate-y-1/2" : "top-full mt-1.5"} rounded-full px-2.5 py-1 text-[11px] font-bold ${p.piloto ? "bg-limao text-grafite" : "bg-grafite/90 text-white/80 ring-1 ring-white/10"}`}>
                  {p.nome}
                </span>
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-end gap-2 text-white/70">
        <MapPin className="h-4 w-4 text-limao" />
        <span className="text-xs font-semibold">Distrito Federal · {cidades} cidades do DF e Entorno</span>
      </div>
    </div>
  );
}
