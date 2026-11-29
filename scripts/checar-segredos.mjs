// Procura chaves e senhas que não podem estar no GitHub nem no site que vai para o navegador.
// Uso: node scripts/checar-segredos.mjs            (arquivos do repositório)
//      node scripts/checar-segredos.mjs .next/static (pacote do navegador, depois do build)
import { execSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const padroes = [
  ["chave secreta do Supabase", /sb_secret_[A-Za-z0-9_-]{16,}/],
  ["chave service_role do Supabase (JWT)", /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]*c2VydmljZV9yb2xl[A-Za-z0-9_-]*\.[A-Za-z0-9_-]{10,}/],
  ["token do Mercado Pago", /APP_USR-\d{6,}-\d{6}-[0-9a-f]{20,}/],
  ["chave da API do Claude", /sk-ant-[A-Za-z0-9_-]{20,}/],
  ["token do GitHub", /gh[pousr]_[A-Za-z0-9]{30,}/],
  ["chave do Resend", /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}/],
  ["segredo do Google OAuth", /GOCSPX-[A-Za-z0-9_-]{20,}/],
  ["token da Meta (WhatsApp)", /\bEAA[A-Za-z0-9]{60,}/],
  ["chave privada", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];
// Nomes de variáveis que só o servidor pode ler: não podem aparecer no pacote do navegador.
const soServidor = ["SUPABASE_SERVICE_ROLE_KEY", "MERCADOPAGO_ACCESS_TOKEN", "MERCADOPAGO_WEBHOOK_SECRET", "ADMIN_SENHA", "CRON_SECRET", "WHATSAPP_TOKEN", "ANTHROPIC_API_KEY", "SMTP_PASS"];

const pasta = process.argv[2];
const arquivos = pasta ? listar(pasta) : execSync("git ls-files", { encoding: "utf8" }).split("\n").filter(Boolean);

function listar(dir) {
  return readdirSync(dir).flatMap((n) => {
    const c = join(dir, n);
    return statSync(c).isDirectory() ? listar(c) : [c];
  });
}

const achados = [];
for (const arquivo of arquivos) {
  if (/\.(png|jpe?g|webp|ico|pdf|woff2?)$/i.test(arquivo) || arquivo === "scripts/checar-segredos.mjs") continue;
  let texto;
  try {
    texto = readFileSync(arquivo, "utf8");
  } catch {
    continue;
  }
  if (/\.env(\.|$)/.test(arquivo.split("/").pop()) && !arquivo.endsWith(".env.example")) achados.push(`${arquivo}: arquivo .env não pode ir para o GitHub`);
  for (const [nome, re] of padroes) if (re.test(texto)) achados.push(`${arquivo}: parece ${nome}`);
  if (pasta) for (const v of soServidor) if (texto.includes(v)) achados.push(`${arquivo}: o navegador recebe o nome ${v}`);
}

if (achados.length) {
  console.error("Possíveis segredos expostos:\n" + achados.map((a) => ` - ${a}`).join("\n"));
  process.exit(1);
}
console.log(`Nenhum segredo encontrado (${arquivos.length} arquivos).`);
