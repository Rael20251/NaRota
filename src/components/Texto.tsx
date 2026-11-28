/** Estilo para páginas de texto longo (termos, privacidade). */
export function Texto({ children }: { children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl rounded-2xl bg-white p-6 ring-1 ring-black/5 sm:p-10 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-extrabold [&_li]:mt-1 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
      {children}
    </article>
  );
}
