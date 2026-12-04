import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { BotaoImprimir } from "@/components/BotaoImprimir";
import { statusMotorista } from "@/lib/contas";
import { linkMotorista, normalizarCodigo, qrSvg } from "@/lib/site";

export const metadata = { title: "Adesivo do motorista · NaRota", robots: { index: false } };

export default async function Adesivo({ searchParams }: { searchParams: Promise<{ codigo?: string }> }) {
  const codigo = normalizarCodigo((await searchParams).codigo);
  // Só imprime adesivo de código aprovado (evita QR que não conta acesso).
  if (!codigo || (await statusMotorista(codigo)) !== "ativo") redirect(codigo ? `/motorista?codigo=${codigo}` : "/motorista");
  const svg = await qrSvg(linkMotorista(codigo));
  return (
    <main className="min-h-screen bg-nevoa p-4 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-sm justify-between print:hidden">
        <a href={`/motorista?codigo=${codigo}`} className="text-sm font-semibold underline">← Voltar</a>
        <BotaoImprimir />
      </div>
      {/* Tamanho pensado para o encosto do banco: 10 x 15 cm. Mesmo visual das peças de divulgação. */}
      <section className="relative mx-auto flex h-[15cm] w-[10cm] max-w-full flex-col overflow-hidden rounded-3xl bg-grafite p-[0.75cm] text-white shadow-xl [print-color-adjust:exact] print:rounded-none print:shadow-none">
        <span aria-hidden="true" className="absolute -right-24 -top-20 h-64 w-64 rounded-full bg-limao opacity-20 blur-3xl" />
        <svg aria-hidden="true" viewBox="0 0 100 150" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
          <path d="M-4 138 C 25 138, 20 90, 50 90 S 80 37, 104 27" fill="none" stroke="#C6F432" strokeOpacity=".3" strokeWidth="1.1" strokeLinecap="round" strokeDasharray="0.1 3.6" />
        </svg>
        <Logo />
        <p className="relative mt-[0.7cm] font-titulo text-[25px] font-extrabold leading-[1.02] tracking-tight">
          Precisa de diarista ou alguém de reparos <span className="text-limao">perto de casa?</span>
        </p>
        <div className="relative mt-auto flex items-center gap-[0.45cm]">
          <div className="w-[4.4cm] shrink-0 rounded-2xl bg-white p-2 shadow-[0_0_0_5px_rgba(198,244,50,.28)]" dangerouslySetInnerHTML={{ __html: svg }} />
          <ul className="space-y-1.5 text-[12px] font-semibold">
            {["Aponte a câmera", "Escolha o serviço", "Chame no WhatsApp"].map((t) => (
              <li key={t} className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-limao" />{t}</li>
            ))}
          </ul>
        </div>
        <div className="relative mt-[0.55cm] flex items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold">Faz algum serviço? <span className="text-limao">Anuncie grátis.</span></p>
            <p className="mt-0.5 text-[9px] text-white/50">Sem taxa. Fale direto com o profissional.</p>
          </div>
          <p className="shrink-0 text-[8px] tracking-widest text-white/40">PARCEIRO {codigo}</p>
        </div>
      </section>
    </main>
  );
}
