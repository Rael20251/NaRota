# Como colocar o NaRota no ar

Guia passo a passo para o Rael. Leva cerca de 40 minutos na primeira vez. Tudo usa planos gratuitos.

Enquanto o banco não estiver ligado, o site funciona em **modo de demonstração**: mostra perfis fictícios e não salva nada. Quando as chaves do Supabase são configuradas, a faixa "Versão de demonstração" some e tudo passa a ser salvo de verdade.

---

## 1. Banco de dados (Supabase)

1. Crie uma conta em [supabase.com](https://supabase.com) (pode entrar com o GitHub).
2. Clique em **New project**.
   - Nome: `narota`
   - Senha do banco: gere uma forte e guarde no seu gerenciador de senhas.
   - Região: **South America (São Paulo)**.
3. Espere o projeto ficar pronto (uns 2 minutos).
4. No menu da esquerda, abra **SQL Editor** e clique em **New query**.
5. Abra o arquivo [`supabase/migrations/20261128000000_modelo_inicial.sql`](../supabase/migrations/20261128000000_modelo_inicial.sql) aqui no GitHub, copie tudo, cole no editor e clique em **Run**. Deve aparecer "Success".
6. Crie o seu código de motorista. Numa nova query, rode (troque pelo seu código, só letras maiúsculas, números, `-` ou `_`):

   ```sql
   insert into motoristas (codigo, nome) values ('RAEL', 'Rael');
   ```

   Para cada motorista parceiro, repita com outro código.

> Quer testar com dados de exemplo antes? Rode também o [`supabase/seed.sql`](../supabase/seed.sql). Antes de divulgar o site, apague esses dados: em **Table Editor**, remova as linhas com telefone começando por `55619000000`.

### Onde pegar as chaves

Em **Project Settings > API** (ou **API Keys**):

| No Supabase | Nome da variável |
|---|---|
| Project URL | `NEXT_PUBLIC_SUPABASE_URL` |
| `anon` / publishable key | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| `service_role` / secret key | `SUPABASE_SERVICE_ROLE_KEY` |

A chave `service_role` é **secreta**: ela abre o banco inteiro. Nunca mande por WhatsApp, nunca coloque no código e nunca use o prefixo `NEXT_PUBLIC_` nela.

---

## 2. Chave da IA (opcional, mas recomendada)

A IA transforma o texto ou áudio do profissional num perfil organizado. Sem ela, o site usa uma organização simples por palavras-chave.

1. Crie uma conta em [console.anthropic.com](https://console.anthropic.com).
2. Em **Billing**, coloque um crédito pequeno (US$ 5 dá para milhares de cadastros) e defina um limite mensal.
3. Em **API Keys**, crie uma chave chamada `narota`. Ela é a `ANTHROPIC_API_KEY`.

---

## 3. Hospedagem (Vercel)

1. Crie uma conta em [vercel.com](https://vercel.com) entrando com o GitHub.
2. Clique em **Add New > Project** e escolha o repositório **NaRota**.
3. Antes de clicar em Deploy, abra **Environment Variables** e adicione:

   | Variável | Valor |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | do passo 1 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | do passo 1 |
   | `SUPABASE_SERVICE_ROLE_KEY` | do passo 1 |
   | `ADMIN_SENHA` | uma senha forte só sua, para o painel `/admin` |
   | `NEXT_PUBLIC_SITE_URL` | `https://narota.com.br` (ou o endereço da Vercel enquanto não tiver domínio) |
   | `ANTHROPIC_API_KEY` | do passo 2 |

4. Clique em **Deploy**. Em 2 minutos o site estará num endereço como `narota.vercel.app`.

Sempre que um PR for aprovado e juntado no `main`, a Vercel publica a nova versão sozinha.

---

## 4. Domínio (quando comprar no registro.br)

1. Na Vercel, abra o projeto > **Settings > Domains** e adicione `narota.com.br` e `www.narota.com.br`.
2. A Vercel mostra os registros de DNS. No [registro.br](https://registro.br), em **DNS** do domínio, crie exatamente esses registros.
3. Pode levar até algumas horas para funcionar. Depois, atualize `NEXT_PUBLIC_SITE_URL` na Vercel e clique em **Redeploy**.

> Imprima os adesivos **só depois** de o domínio final funcionar, porque o QR leva para esse endereço.

---

## 5. Conferir depois de publicar

- [ ] A página inicial abre e **não** mostra a faixa "Versão de demonstração".
- [ ] `/admin` pede senha. Com a senha certa, mostra a fila (vazia no começo).
- [ ] Cadastre um perfil de teste em `/ofereco`. Ele aparece em `/admin` como "Perfil novo". Aprove e veja se aparece em `/buscar`.
- [ ] Abra `seu-site/?m=RAEL` no celular. Depois, em `/motorista?codigo=RAEL`, o acesso aparece na semana atual.
- [ ] Toque em "Chamar no WhatsApp" num perfil. O contato aparece em "Contatos" no painel do motorista.

## Como funciona a moderação

- Todo perfil e toda vaga nova entram **em revisão** e só aparecem depois de aprovados em `/admin`.
- Antes de aprovar, mande uma mensagem no WhatsApp para o número cadastrado e confirme que é a própria pessoa. O site ainda não confirma o número por código (isso vem na fase do WhatsApp).
- Avaliações também passam pela fila. Elas só ficam visíveis quando as duas partes avaliaram, ou depois de 14 dias.
- Em denúncias, "Ocultar anúncio" tira o perfil ou a vaga do ar; "Arquivar" só encerra a denúncia.

## O que ainda não está ligado

- **Entrar com código**: a tela `/entrar` ainda é demonstração. Não é necessária no piloto, porque o cadastro usa o WhatsApp informado.
- **Mensagem automática "Fechou?"**: o site já registra cada contato e a data para perguntar; o envio pelo WhatsApp entra na Fase 5.
- **Pagamento do destaque**: a página `/destaque` explica os planos; o link de Pix entra na Fase 5.
