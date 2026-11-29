import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { BotaoImprimir } from "@/components/BotaoImprimir";
import { statusMotorista } from "@/lib/contas";
import { linkMotorista, normalizarCodigo, qrSvg } from "@/lib/site";

export const metadata = { title: "Adesivo do motorista · NaRota" };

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
      {/* Tamanho pensado para o encosto do banco: 10 x 15 cm */}
      <section className="mx-auto flex h-[15cm] w-[10cm] max-w-full flex-col justify-between overflow-hidden rounded-3xl bg-grafite p-6 text-white shadow-xl print:shadow-none">
        <Logo />
        <div>
          <p className="text-[22px] font-extrabold leading-tight">
            Precisa de diarista ou eletricista <span className="text-limao">perto de casa?</span>
          </p>
          <p className="mt-2 text-sm text-white/70">Aponte a câmera do celular.</p>
        </div>
        <div className="mx-auto w-[5.2cm] rounded-2xl bg-white p-2" dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="text-center">
          <p className="text-sm font-semibold">Faz algum serviço? Cadastre-se grátis.</p>
          <p className="mt-1 text-[10px] tracking-widest text-white/40">PARCEIRO {codigo}</p>
        </div>
      </section>
    </main>
  );
}
