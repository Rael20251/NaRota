import Link from "next/link";
import { Logo } from "./Logo";

export function EmConstrucao({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <main className="min-h-screen bg-grafite px-4 py-6 text-white">
      <div className="mx-auto max-w-xl">
        <Link href="/" aria-label="Voltar ao início">
          <Logo />
        </Link>
        <h1 className="mt-12 text-3xl font-extrabold tracking-tight">{titulo}</h1>
        <p className="mt-3 text-white/70">{texto}</p>
        <p className="mt-8 inline-block rounded-full bg-limao px-3 py-1 text-sm font-bold text-grafite">
          Em construção
        </p>
        <p className="mt-10">
          <Link href="/" className="text-limao underline underline-offset-4">
            Voltar ao início
          </Link>
        </p>
      </div>
    </main>
  );
}
