<p align="center"><img src="brand/narota-a-rota.png" alt="NaRota" width="420"></p>

# NaRota

Plataforma local que conecta quem oferece serviços, quem procura diárias e freelas e quem precisa contratar, em Brasília. A divulgação é feita por QR Code em carros de aplicativo, com um código por motorista.

- Cadastro grátis, com IA que monta o perfil a partir de texto ou áudio.
- Busca por categoria, bairro e disponibilidade.
- Contato direto pelo WhatsApp. A plataforma não intermedeia pagamento e nunca cobra por contato.
- Avaliação dos dois lados depois de uma contratação confirmada.
- Receita por destaque de perfil e vaga em destaque.

## Documentos

- [Como colocar no ar](docs/COLOCAR_NO_AR.md): Supabase, Vercel, chaves e domínio, passo a passo.
- [Convites e guia do perfil](docs/CONVITES.md): mensagens prontas para recrutar profissionais.
- [Cronograma e ordem de execução](ROADMAP.md): 11 semanas, de 30/11/2026 a 14/02/2027.
- [Proposta de produto v2](docs/NaRota_Proposta_v2.pdf)
- [Logos (conceitos)](brand/)

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
cp .env.example .env.local   # preencha com os dados do Supabase
npm run dev                  # abre em http://localhost:3000
npm test                     # testes automáticos
npm run build && npm run e2e  # caminhos principais num navegador, em tamanho de celular
```

Sem o `.env.local` preenchido, o site abre em modo de demonstração.

## Stack

- [Next.js](https://nextjs.org) (App Router, TypeScript, Tailwind) hospedado na Vercel.
- [Supabase](https://supabase.com) para o banco (Postgres). O site fala com o banco só pelo servidor, com a chave de serviço; a chave pública não lê nada direto.
- O modelo de dados está em [`supabase/migrations`](supabase/migrations) e as verificações em [`supabase/tests`](supabase/tests). O [guia](docs/COLOCAR_NO_AR.md) explica como aplicar.
- IA do cadastro: API do Claude, com organização por palavras-chave quando não há chave.
- Verificação automática no GitHub (`.github/workflows/ci.yml`): lint, tipos, testes, build e as regras do banco num Postgres de teste.

## Telas

| Rota | Tela |
|---|---|
| `/` | Início com as entradas |
| `/buscar` | Buscar profissional por serviço, bairro, dia e palavra-chave |
| `/profissional/[id]` | Perfil com avaliações, selo de verificação, comparecimento e botão de WhatsApp |
| `/ofereco` | Cadastro em 4 passos: conta em texto ou voz, a IA monta o perfil, a pessoa revisa e publica |
| `/procuro-trabalho` | Diárias, freelas e vagas |
| `/oportunidade/[id]` | Detalhe da vaga com "Tenho interesse" |
| `/contratar` | Publicar diária ou vaga |
| `/entrar` | Entrar com WhatsApp e código |
| `/fechou/[id]` | Pergunta "Fechou o serviço?" enviada 2 dias depois do contato |
| `/avaliar/[id]` | Avaliação bilateral com critérios |
| `/denunciar` | Denúncia de perfil ou vaga |
| `/motorista` | Painel do motorista parceiro com QR e acessos |
| `/motorista/adesivo` | Adesivo 10 x 15 cm para imprimir |
| `/destaque` | Planos de destaque |
| `/admin` | Moderação de perfis, vagas, avaliações e denúncias (protegido por `ADMIN_SENHA`) |
| `/termos`, `/privacidade` | Rascunhos dos termos e da política (LGPD) |

Enquanto o Supabase não está ligado, as telas usam **dados de demonstração** (`src/lib/dados.ts`), e um aviso no topo deixa isso claro. Com o banco ligado, cadastros, vagas, contatos, "Fechou?", avaliações, denúncias, acessos pelo QR e moderação são salvos de verdade.

## Estrutura

```
src/app/            páginas e rotas de API (/api/perfis, /api/vagas, /api/pedidos, /api/avaliacoes...)
src/components/     componentes de tela
src/lib/repo.ts     acesso aos dados: Supabase quando configurado, demonstração quando não
src/lib/            dados de demonstração, IA do cadastro, QR
src/middleware.ts   código do motorista no QR (?m=CODIGO) e senha do /admin
supabase/           migração, dados de exemplo e verificações do banco
tests/              testes automáticos (Vitest)
docs/ brand/        proposta, logos e prints
```

## Status

Fase 1: telas do MVP prontas e ligadas ao banco. Falta criar as contas do Supabase e da Vercel ([guia](docs/COLOCAR_NO_AR.md)), o login por código e o WhatsApp automático. Veja o [cronograma](ROADMAP.md).
