import Link from "next/link";
import { redirect } from "next/navigation";
import { sessaoAtual } from "@/lib/auth";
import { codigoDoMotorista, contaDaSessao } from "@/lib/contas";
import { Pagina } from "@/components/Pagina";
import { Cartao, estiloBotao, estiloBotaoEscuro, estiloCampo } from "@/components/ui";
import { metricasMotorista } from "@/lib/repo";
import { linkMotorista, normalizarCodigo, qrSvg } from "@/lib/site";

export const metadata = { title: "Motorista parceiro · NaRota" };

// Números de demonstração, usados quando o banco não está configurado.
const semanasDemo = [
  { semana: "11 a 17/01", acessos: 18, cadastros: 2, contatos: 3 },
  { semana: "18 a 24/01", acessos: 27, cadastros: 4, contatos: 6 },
  { semana: "25 a 31/01", acessos: 22, cadastros: 3, contatos: 5 },
];

export default async function Motorista({ searchParams }: { searchParams: Promise<{ codigo?: string }> }) {
  const codigo = normalizarCodigo((await searchParams).codigo);
  if (!codigo) {
    // Motorista logado com código aprovado vai direto para o próprio painel.
    const sessao = await sessaoAtual();
    const conta = sessao && (await contaDaSessao(sessao));
    const meu = conta && (await codigoDoMotorista(conta.id));
    if (meu) redirect(`/motorista?codigo=${meu}`);
  }
  const svg = codigo ? await qrSvg(linkMotorista(codigo)) : null;
  const doBanco = codigo ? await metricasMotorista(codigo) : null;
  const demo = doBanco === null;
  const semanas = demo
    ? semanasDemo
    : doBanco.map((s) => ({ ...s, semana: `semana de ${s.semana.slice(8, 10)}/${s.semana.slice(5, 7)}` }));
  const naoCadastrado = !demo && !semanas.length;
  const total = semanas.reduce(
    (t, s) => ({ acessos: t.acessos + s.acessos, cadastros: t.cadastros + s.cadastros, contatos: t.contatos + s.contatos }),
    { acessos: 0, cadastros: 0, contatos: 0 },
  );
  const maior = Math.max(1, ...semanas.map((s) => s.acessos));

  return (
    <Pagina titulo="Motorista parceiro" sub="Seu QR no encosto do banco leva passageiros ao NaRota. Aqui você acompanha quantos vieram pelo seu carro.">
      {!codigo ? (
        <Cartao className="mx-auto max-w-md">
          <form method="get">
            <h2 className="text-xl font-extrabold">Seu código de parceiro</h2>
            <p className="mt-1 text-sm text-grafite/60">
              Use o código que você recebeu ao entrar no programa. Ainda não é parceiro?{" "}
              <Link href="/conta" className="font-semibold underline">Peça pela sua conta</Link>.
            </p>
            <input name="codigo" required pattern="[A-Za-z0-9_\-]{2,32}" className={`${estiloCampo} mt-4 uppercase`} placeholder="RAEL" />
            <button className={`${estiloBotao} mt-4 w-full`}>Ver meu painel</button>
          </form>
        </Cartao>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <Cartao className="text-center">
            <p className="text-sm font-semibold text-grafite/60">Código</p>
            <p className="text-2xl font-extrabold tracking-wider">{codigo}</p>
            <div className="mx-auto mt-4 w-56 rounded-xl bg-white p-2 ring-1 ring-black/10" dangerouslySetInnerHTML={{ __html: svg! }} />
            <p className="mt-3 break-all text-xs text-grafite/50">{linkMotorista(codigo)}</p>
            <Link href={`/motorista/adesivo?codigo=${codigo}`} className={`${estiloBotaoEscuro} mt-4 w-full`}>Imprimir adesivo</Link>
          </Cartao>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              {([
                ["Acessos", total.acessos],
                ["Cadastros", total.cadastros],
                ["Contatos", total.contatos],
              ] as const).map(([t, v]) => (
                <Cartao key={t} className="text-center">
                  <p className="text-3xl font-extrabold">{v}</p>
                  <p className="text-sm text-grafite/60">{t}</p>
                </Cartao>
              ))}
            </div>
            <Cartao>
              <h2 className="font-bold">Acessos por semana</h2>
              <ul className="mt-4 space-y-3">
                {semanas.map((s) => (
                  <li key={s.semana} className="grid grid-cols-[120px_1fr_40px] items-center gap-3 text-sm">
                    <span className="text-grafite/60">{s.semana}</span>
                    <span className="h-3 rounded-full bg-black/5">
                      <span className="block h-3 rounded-full bg-limao" style={{ width: `${(s.acessos / maior) * 100}%` }} />
                    </span>
                    <b className="text-right">{s.acessos}</b>
                  </li>
                ))}
              </ul>
              {naoCadastrado && <p className="mt-2 text-sm text-grafite/60">Ainda não há acessos para este código. Confira se ele está certo.</p>}
              <p className="mt-4 text-xs text-grafite/50">
                {demo ? "Números de demonstração. " : ""}Acesso é cada vez que alguém abre o NaRota pelo seu QR; não é o mesmo que pessoas diferentes.
              </p>
            </Cartao>
            <Cartao>
              <h2 className="font-bold">Seus ganhos (em teste)</h2>
              <p className="mt-1 text-sm text-grafite/70">
                Quando alguém que chegou pelo seu QR comprar um destaque, você recebe uma parte. O valor e a forma de pagamento estão em teste
                no piloto.
              </p>
              <p className="mt-3 text-sm">
                <b>Lembrete:</b> não mexa no celular para mostrar o QR durante a corrida. O adesivo faz o trabalho.
              </p>
            </Cartao>
          </div>
        </div>
      )}
    </Pagina>
  );
}
