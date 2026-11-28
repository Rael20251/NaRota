<p align="center"><img src="brand/narota-a-rota.png" alt="NaRota" width="420"></p>

# NaRota

Plataforma local que conecta quem oferece serviços, quem procura diárias e freelas e quem precisa contratar, em Brasília. A divulgação é feita por QR Code em carros de aplicativo, com um código por motorista.

- Cadastro grátis, com IA que monta o perfil a partir de texto ou áudio.
- Busca por categoria, bairro e disponibilidade.
- Contato direto pelo WhatsApp. A plataforma não intermedeia pagamento e nunca cobra por contato.
- Avaliação dos dois lados depois de uma contratação confirmada.
- Receita por destaque de perfil e vaga em destaque.

## Documentos

- [Cronograma e ordem de execução](ROADMAP.md): 11 semanas, de 30/11/2026 a 14/02/2027.
- [Proposta de produto v2](docs/NaRota_Proposta_v2.pdf)
- [Logos (conceitos)](brand/)

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
cp .env.example .env.local   # preencha com os dados do Supabase
npm run dev                  # abre em http://localhost:3000
```

## Stack

- [Next.js](https://nextjs.org) (App Router, TypeScript, Tailwind) hospedado na Vercel.
- [Supabase](https://supabase.com) para banco (Postgres), login por telefone e arquivos.
- O modelo de dados está em [`supabase/migrations`](supabase/migrations). Para aplicar: no painel do Supabase, abra o SQL Editor, cole o arquivo e execute.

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
| `/admin` | Moderação de perfis, vagas, documentos e denúncias |
| `/termos`, `/privacidade` | Rascunhos dos termos e da política (LGPD) |

Enquanto o Supabase não está ligado, as telas usam **dados de demonstração** (`src/lib/dados.ts`), e um aviso no topo deixa isso claro.

## Estrutura

```
src/app/            páginas e rotas de API (/api/pedidos, /api/estruturar-perfil)
src/components/     componentes de tela
src/lib/            dados de demonstração, IA do cadastro, QR, cliente do Supabase
src/middleware.ts   guarda o código do motorista que vem no QR (?m=CODIGO)
supabase/           migrações do banco
docs/ brand/        proposta, logos e prints
```

## Status

Fase 1: todas as telas do MVP prontas com dados de demonstração. Falta ligar o Supabase, o login real e o WhatsApp. Veja o [cronograma](ROADMAP.md).
