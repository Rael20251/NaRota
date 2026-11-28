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

## Estrutura

```
src/app/            páginas (início, buscar, ofereço, procuro trabalho, contratar)
src/components/     Logo e componentes de tela
src/lib/            cliente do Supabase
src/middleware.ts   guarda o código do motorista que vem no QR (?m=CODIGO)
supabase/           migrações do banco
docs/ brand/        proposta e logos
```

## Status

Fase 0 e começo da Fase 1: base do site, página inicial e modelo de dados. Veja o [cronograma](ROADMAP.md).
