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
| Secret key (`sb_secret_...`, ou a antiga `service_role`) | `SUPABASE_SERVICE_ROLE_KEY` |

A chave publishable (`sb_publishable_...`) não é usada pelo site por enquanto.

A chave `service_role` é **secreta**: ela abre o banco inteiro. Nunca mande por WhatsApp, nunca coloque no código e nunca use o prefixo `NEXT_PUBLIC_` nela.

---

## 2. Chave da IA (opcional, mas recomendada)

A IA transforma o texto ou áudio do profissional num perfil organizado. Sem ela, o site usa uma organização simples por palavras-chave.

1. Crie uma conta em [console.anthropic.com](https://console.anthropic.com).
2. Em **Billing**, coloque um crédito pequeno (US$ 5 dá para algumas centenas de cadastros) e defina um limite mensal. O site limita a IA a 12 pedidos por hora por aparelho; passando disso, usa a organização simples.
3. Em **API Keys**, crie uma chave chamada `narota`. Ela é a `ANTHROPIC_API_KEY`.

---

## 3. Hospedagem (Vercel)

1. Crie uma conta em [vercel.com](https://vercel.com) entrando com o GitHub.
2. Clique em **Add New > Project** e escolha o repositório **NaRota**.
3. Antes de clicar em Deploy, abra **Environment Variables** e adicione:

   | Variável | Valor |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | do passo 1 |
   | `SUPABASE_SERVICE_ROLE_KEY` | do passo 1 |
   | `ADMIN_SENHA` | uma senha forte só sua, para o painel `/admin` |
   | `NEXT_PUBLIC_SITE_URL` | Opcional. Sem ela, o site usa o domínio de produção da Vercel (hoje narota-theta.vercel.app; vira narota.com.br sozinho quando o domínio for o principal na Vercel). |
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

## 6. Ligar o login (contas)

Sem estes passos o site continua publicando sem conta, como antes.

1. **Chave pública na Vercel**: no Supabase, **Project Settings > API Keys**, copie a *Publishable key* (`sb_publishable_...`). Na Vercel, **Settings > Environment Variables**, crie `NEXT_PUBLIC_SUPABASE_ANON_KEY` com ela. Essa chave pode ir para o navegador; a secreta, nunca.
2. **Endereços de volta**: no Supabase, **Authentication > URL Configuration**:
   - *Site URL*: o endereço do site (ex.: `https://narota-theta.vercel.app`, depois `https://narota.com.br`).
   - *Redirect URLs*: adicione `https://narota-theta.vercel.app/auth/callback` (e o do domínio, quando tiver).
3. **Código no e-mail**: em **Authentication > Emails**, nos modelos *Magic Link* e *Confirm signup*, troque o texto para mostrar o código: `Seu código do NaRota: {{ .Token }}`. Pode manter o link junto.
4. **E-mails para qualquer pessoa**: o envio que vem com o Supabase só manda para quem é da equipe do projeto e poucos por hora. Para o público, crie uma conta grátis no [Resend](https://resend.com) e, em **Authentication > Emails > SMTP Settings**, ligue *Custom SMTP* com os dados do Resend.
5. **Entrar com Google** (opcional): no [Google Cloud Console](https://console.cloud.google.com), crie um *OAuth client ID* do tipo *Web* com a URL de retorno que o Supabase mostra em **Authentication > Sign In / Providers > Google**. Cole o *Client ID* e o *Client Secret* lá e ligue o Google. O botão aparece sozinho no `/entrar`.
6. Faça **Redeploy** na Vercel.

### Plano grátis

Cada conta tem 1 anúncio de perfil ativo e 1 vaga aberta por vez. Para liberar mais para alguém, no Supabase, **Table Editor > usuarios**, mude `plano` para `pro` (até 10).

### Avisos por e-mail

Com `RESEND_API_KEY` e `AVISO_EMAIL` na Vercel, chega um e-mail a cada anúncio, vaga, denúncia ou pedido de motorista parceiro novo.

### Alertas de busca

Quem não acha resultado pode pedir um aviso por e-mail. Os alertas só são enviados com `RESEND_API_KEY` **e** `AVISO_REMETENTE` (domínio verificado no Resend). Cada e-mail traz o link para cancelar.

### Ajuda e encarregado (LGPD)

A página `/ajuda` mostra os canais de `SUPORTE_WHATSAPP`, `SUPORTE_EMAIL` e `SUPORTE_HORARIO`. A Política de Privacidade mostra `ENCARREGADO_NOME` e `ENCARREGADO_EMAIL`. Sem eles, o site não inventa contato: só mostra as respostas e o aviso de que o encarregado será publicado.

## 7. Pix dos destaques (Mercado Pago)

1. Em mercadopago.com.br/developers, **Suas integrações > Criar aplicação** (pagamentos on-line, Checkout API).
2. Em **Credenciais de produção**, copie o *Access Token* e coloque na Vercel como `MERCADOPAGO_ACCESS_TOKEN`. Ele é secreto: nunca use `NEXT_PUBLIC_`.
3. Em **Webhooks**, cadastre `https://SEU-SITE/api/pagamentos/mercadopago` com o evento **Pagamentos**. Copie a *assinatura secreta* para `MERCADOPAGO_WEBHOOK_SECRET`.
4. Faça um Redeploy. O botão "Pagar com Pix" aparece em `/destaque`, no perfil e na vaga.

Como funciona: o site cria a cobrança Pix (vale 60 minutos) e só liga o destaque quando o próprio servidor consulta o Mercado Pago e vê o pagamento aprovado, no valor certo. Notificações repetidas não ativam duas vezes. Um segundo destaque comprado para o mesmo anúncio começa quando o primeiro termina. O destaque sai sozinho no fim do prazo; estorno tira na hora.

## 8. WhatsApp automático (código e "Fechou?")

Com isso ligado, quem publica confirma o número por código (e ganha o selo "Telefone confirmado"), e as duas partes de um contato recebem o "Fechou?" pelo WhatsApp. Enquanto não estiver ligado, o "Fechou?" sai por e-mail para quem tem conta (seção 9).

1. Em developers.facebook.com, crie um app do tipo **Empresa** e adicione o produto **WhatsApp**. Use um número que **não** esteja no WhatsApp do celular (pode ser um chip novo).
2. Em **WhatsApp > Configuração da API**, copie o **ID do número de telefone** para `WHATSAPP_PHONE_NUMBER_ID`.
3. Crie um **usuário do sistema** (Configurações do negócio > Usuários do sistema), dê acesso ao app e gere um token permanente com `whatsapp_business_messaging`. Coloque em `WHATSAPP_TOKEN`. É secreto: nunca use `NEXT_PUBLIC_`.
4. Cadastre um **método de pagamento** na conta do WhatsApp Business (a Meta cobra por mensagem de modelo).
5. Em **Gerenciador do WhatsApp > Modelos de mensagem**, crie e espere aprovar:
   - `narota_codigo`, categoria **Autenticação**, idioma Português (BR), botão **Copiar código**. A Meta monta o texto ("*123456* é seu código de verificação.").
   - `narota_fechou`, categoria **Utilidade**, idioma Português (BR). Texto:
     > Olá! Há alguns dias {{1}} pelo NaRota. O serviço fechou? Conte em 1 toque. Se fechou, você pode avaliar.

     Exemplo para {{1}}: "um cliente te chamou pelo seu anúncio de eletricista". Botão **Visitar site**, URL dinâmica: `https://SEU-SITE/f/{{1}}` (exemplo: `https://SEU-SITE/f/abc123`).
6. Na Vercel, coloque também `CRON_SECRET` (qualquer frase longa). A Vercel chama `/api/cron/diario` todo dia às 10h de Brasília (arquivo `vercel.json`): ela manda o "Fechou?" e os lembretes da seção 9.
7. Redeploy. A partir daí, publicar pede o código, e o "Fechou?" sai 2 dias depois de cada contato.

Se mudar o domínio (narota.com.br), edite a URL do botão do modelo `narota_fechou`.

## 9. Avisos e lembretes (e-mail e WhatsApp)

O site avisa as pessoas sozinho: anúncio aprovado, pedido de orçamento recebido, vaga nova na área do profissional, "Fechou?" dois dias depois do contato, lembrete da véspera do serviço com "vou / não vou", "o profissional compareceu?", segundo lembrete para avaliar, destaque acabando, anúncio parado há 30 dias e um resumo toda segunda. Cada aviso sai uma vez só, e a pessoa pode desligar em **Minha conta > Avisos**.

Os avisos saem por **e-mail** e/ou **WhatsApp**. Sem nenhum dos dois configurado, nada é enviado.

**E-mail agora, com o Gmail** (até uns 500 por dia). Use a mesma senha de app do Gmail que está no Supabase. Na Vercel:

| Variável | Valor |
|---|---|
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORTA` | `465` |
| `SMTP_USUARIO` | o seu Gmail |
| `SMTP_SENHA` | a senha de app (16 letras) |
| `SMTP_REMETENTE` | `NaRota <seu-gmail@gmail.com>` |

Isso também liga os **alertas de busca**. Quando tiver o domínio, troque pelo Resend (`RESEND_API_KEY` + `AVISO_REMETENTE` com @narota.com.br) e apague as `SMTP_*`.

**WhatsApp** (depois da seção 8): crie mais um modelo e coloque o nome dele em `WHATSAPP_MODELO_AVISO`.
- Nome `narota_aviso`, categoria **Utilidade**, Português (BR). Texto: `Aviso do NaRota: {{1}}` (exemplo: "Seu anúncio foi aprovado e já aparece na busca.").
- Botão **Visitar site**, URL dinâmica: `https://SEU-SITE/{{1}}` (exemplo: `https://SEU-SITE/conta`).

Depois, Redeploy.

## 10. Fotos dos trabalhos

A migração `20261201000000_ideias_concorrentes.sql` cria o espaço `fotos` no **Storage** do Supabase (público, até 1 MB por foto, só JPG e WebP). O celular reduz a foto antes de enviar. Cada foto entra na fila do `/admin` como "Foto nova" e só aparece no perfil depois de aprovada. Se o espaço não aparecer em **Storage**, crie um bucket público chamado `fotos`.

## Como funciona a moderação

- Todo perfil e toda vaga nova entram **em revisão** e só aparecem depois de aprovados em `/admin`. A fila mostra o anúncio completo e o botão "Confirmar no WhatsApp".
- **Anúncio editado**: a versão aprovada continua no ar enquanto a mudança espera na fila, com o que muda lado a lado. Preço, dias e turnos mudam na hora. Precisa da migração `20261224000000_edicoes_perfil.sql`; sem ela, editar tira o anúncio do ar até aprovar de novo.
- Com o WhatsApp automático ligado (seção 8), só publica quem confirmou o número por código; na fila aparece "verificação nível 1". Sem ele, mande uma mensagem no WhatsApp para o número cadastrado antes de aprovar.
- Avaliações também passam pela fila. Elas só ficam visíveis quando as duas partes avaliaram, ou depois de 14 dias. Avaliação alterada volta para a fila.
- Em denúncias, "Ocultar anúncio" tira o perfil ou a vaga do ar; "Arquivar" só encerra a denúncia.
- **Recusar** abre dois caminhos: "Pedir ajuste" (a pessoa vê o recado em "Minha conta", corrige e reenvia) e "Recusar de vez". Os dois mandam o motivo por e-mail.
- **Bloquear a conta** esconde os anúncios e encerra as vagas dela, e não deixa publicar de novo. A lista de contas bloqueadas, com o botão para desbloquear, fica na mesma aba. Precisa da migração `20261224120000_moderacao_motivo.sql`.
- Ao aprovar um profissional, os pedidos de orçamento parados da mesma profissão e região vão para ele (até 5), e os clientes com conta são avisados.
- **Vagas** encerram sozinhas quando a data passa. As sem data recebem a pergunta "ainda está aberta?" com 30 dias e encerram 7 dias depois, se ninguém tocar em Renovar.
- **Fotos** dos trabalhos chegam na fila com a imagem. Aprovar mostra no perfil; recusar esconde.
- Pedidos de **motorista parceiro** chegam na fila. Ao aprovar, o código passa a contar os acessos do QR e a pessoa vê o painel em "Minha conta".

## O que ainda não está ligado

- **"Fechou?" pelo WhatsApp**: pronto, liga com a seção 8. Por e-mail já funciona com a seção 9.
- **Pagamento do destaque**: pronto, mas só aparece depois de configurar o Mercado Pago (seção 7).
