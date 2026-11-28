# NaRota: ordem de execução e cronograma

Baseado na [Proposta v2](docs/NaRota_Proposta_v2.pdf). Começa na segunda, 30/11/2026, e termina com uma decisão de continuar ou mudar em 14/02/2027 (11 semanas).

**Premissas**
- Nome: **NaRota** (escolhido em 28/11/2026). Domínio e marca ainda precisam ser checados.
- Equipe: Rael (produto, recrutamento, motoristas) + Claude (código, textos, documentos). Rael em meio período.
- Recorte do piloto: **diarista** e **reparos residenciais**, em **Águas Claras** e **Asa Sul**.
- Sem intermediar pagamento. Cobrança só por destaque e vaga em destaque.
- Feriados com ritmo menor: Natal (25/12), Ano-Novo (01/01) e Carnaval (08 e 09/02/2027).

---

## Visão geral

| Fase | Semanas | Datas | Entrega principal |
|---|---|---|---|
| 0. Fundamentos | S1 | 30/11 – 06/12 | Repositório, stack, domínio e checagem de marca, rascunho de termos |
| 1. MVP | S2 – S4 | 07/12 – 27/12 | Site no ar com cadastro, busca, perfil, contato registrado e QR por motorista |
| 2. Cadastro por WhatsApp e testes | S5 | 28/12 – 03/01 | Cadastro por áudio no WhatsApp; teste com 5 pessoas reais |
| 3. Oferta (profissionais) | S5 – S6 | 28/12 – 10/01 | 30 perfis, pelo menos 5 por categoria e região |
| 4. QR nos carros | S7 – S8 | 11/01 – 24/01 | Adesivos em 4 a 6 carros; primeiros contatos vindos do QR |
| 5. "Fechou?" e cobrança | S9 – S10 | 25/01 – 07/02 | Confirmação de contratação, avaliações, destaque pago, vaga em destaque |
| 6. Decisão | S11 | 08/02 – 14/02 | Relatório do piloto e decisão: seguir, ajustar ou mudar |

A ordem importa: **oferta antes de demanda**. O QR só vai para os carros quando houver pelo menos 5 perfis por categoria e região, para o passageiro não encontrar uma lista vazia.

---

## Fase 0. Fundamentos (S1: 30/11 – 06/12)

| # | Tarefa | Responsável | Pronto quando |
|---|---|---|---|
| 0.1 | ✅ Criar o repositório `NaRota` no GitHub e liberar o acesso ao Claude | Rael | Feito em 28/11 |
| 0.2 | Subir README, este ROADMAP e a proposta v2 | Claude | Arquivos no repositório |
| 0.3 | Criar issues e milestones (uma milestone por fase) | Claude | Todas as tarefas abaixo viram issues |
| 0.4 | Definir a stack (proposta abaixo) e criar o esqueleto do projeto | Claude | Projeto roda localmente e faz deploy de uma página "em breve" |
| 0.5 | Checar domínio no registro.br e marca no INPI (classes 35 e 42); reservar @ no Instagram | Rael | Domínio comprado ou alternativa escolhida |
| 0.6 | Criar conta WhatsApp Business (número do projeto) | Rael | Número ativo |
| 0.7 | Rascunho de Termos de Uso e Política de Privacidade (LGPD, sem vínculo empregatício, sem cobrança por contato) | Claude | Rascunho para revisão do Rael |

**Stack proposta** (simples, barata e com plano gratuito para o piloto):
- Front-end e back-end: **Next.js** hospedado na **Vercel**.
- Banco, login por telefone e arquivos: **Supabase** (Postgres).
- IA que monta o perfil a partir de texto ou áudio: **API do Claude** (texto) + transcrição de áudio.
- WhatsApp: **WhatsApp Cloud API** (Meta) para cadastro e para a pergunta "Fechou?".
- QR Codes: gerados pelo próprio sistema, com o código do motorista no link (`/?m=CODIGO`).
- Pagamento do destaque: **link de Pix** de um provedor (ex.: Mercado Pago), sem guardar dados de cartão.

> Se preferir começar pelo Lovable, como estava na proposta, ele gera React + Supabase e sincroniza com o GitHub. Dá para começar nele e depois o Claude continua no mesmo repositório.

---

## Fase 1. MVP (S2 – S4: 07/12 – 27/12)

**S2 (07/12 – 13/12): base e cadastro**
| # | Tarefa | Responsável |
|---|---|---|
| 1.1 | Modelo de dados: usuário, perfil, oportunidade, pedido de contato, contratação, avaliação, motorista/origem, destaque | Claude |
| 1.2 | Login por telefone (código por SMS ou WhatsApp) | Claude |
| 1.3 | Página inicial com as 3 entradas (busco profissional, ofereço serviços, preciso contratar) | Claude |
| 1.4 | Cadastro de profissional pelo site, com IA que transforma o texto em perfil e pede aprovação | Claude |
| 1.5 | Identidade visual (logo "Rota", grafite + verde-limão) aplicada | Claude |

**S3 (14/12 – 20/12): busca, perfil e contato**
| # | Tarefa | Responsável |
|---|---|---|
| 1.6 | Busca por categoria, bairro e disponibilidade | Claude |
| 1.7 | Página de perfil com avaliações, nível de verificação e faixa de preço | Claude |
| 1.8 | Botão "Chamar no WhatsApp" que registra o pedido antes de abrir a conversa | Claude |
| 1.9 | Publicar oportunidade (diária ou vaga) e lista de oportunidades | Claude |
| 1.10 | Começar a lista de profissionais para convidar (grupos de bairro, lojas de material, indicações) | Rael |

**S4 (21/12 – 27/12, semana do Natal): motoristas e admin**
| # | Tarefa | Responsável |
|---|---|---|
| 1.11 | QR por motorista e painel simples (visitas, cadastros e contatos por código) | Claude |
| 1.12 | Painel de administração: aprovar ou ocultar perfis, denúncias, categorias | Claude |
| 1.13 | Termos e privacidade publicados no site | Claude + Rael |
| 1.14 | Site no ar no domínio | Claude |

---

## Fase 2. Cadastro por WhatsApp e testes (S5: 28/12 – 03/01)

| # | Tarefa | Responsável |
|---|---|---|
| 2.1 | Cadastro pelo WhatsApp: o profissional manda um áudio, a IA monta o perfil e devolve o link para aprovar | Claude |
| 2.2 | Teste com 5 pessoas reais (3 profissionais, 2 contratantes), anotando onde travam | Rael |
| 2.3 | Correções do teste | Claude |

## Fase 3. Oferta (S5 – S6: 28/12 – 10/01)

| # | Tarefa | Responsável |
|---|---|---|
| 3.1 | Convidar 40 a 50 profissionais para conseguir 30 perfis publicados | Rael |
| 3.2 | Verificação nível 1 (telefone) para todos; nível 2 (documento + selfie) para quem quiser | Claude (sistema) + Rael (revisão) |
| 3.3 | Mensagens prontas de convite e um mini guia "como montar seu perfil" | Claude |
| 3.4 | Conferir a meta: **pelo menos 5 perfis em cada combinação** de categoria e região | Rael |

## Fase 4. QR nos carros (S7 – S8: 11/01 – 24/01)

| # | Tarefa | Responsável |
|---|---|---|
| 4.1 | Arte do adesivo com a chamada para quem contrata ("Precisa de diarista ou eletricista perto de casa?") | Claude |
| 4.2 | Imprimir adesivos (gráfica) | Rael |
| 4.3 | Convidar 3 a 5 motoristas parceiros e combinar o repasse a testar | Rael |
| 4.4 | QR no carro do Rael e dos parceiros | Rael |
| 4.5 | Acompanhar semanalmente: escaneamentos, buscas, contatos por motorista | Claude (relatório) |
| 4.6 | Divulgação complementar em 2 ou 3 grupos de condomínio | Rael |

## Fase 5. "Fechou?" e cobrança (S9 – S10: 25/01 – 07/02)

| # | Tarefa | Responsável |
|---|---|---|
| 5.1 | Mensagem automática "Fechou o serviço?" 2 dias depois do contato, para as duas partes | Claude |
| 5.2 | Avaliação bilateral liberada quando as duas partes confirmam; oculta até ambas avaliarem ou 14 dias | Claude |
| 5.3 | Botão "Chamar de novo" | Claude |
| 5.4 | Destaque pago (R$ 4,90 por 7 dias e R$ 14,90 por 30 dias), marcado como patrocinado | Claude |
| 5.5 | Vaga em destaque para empresas; oferecer a 3 a 5 buffets ou síndicos | Claude (sistema) + Rael (venda) |
| 5.6 | Confirmação 24h antes para diárias e indicador de comparecimento | Claude |

## Fase 6. Decisão (S11: 08/02 – 14/02, semana do Carnaval)

| # | Tarefa | Responsável |
|---|---|---|
| 6.1 | Entrevistar 5 profissionais e 5 contratantes | Rael |
| 6.2 | Relatório do piloto com os números abaixo | Claude |
| 6.3 | Decidir: seguir e ampliar, ajustar o canal ou mudar a proposta | Rael |

---

## Metas do piloto (para a decisão de 14/02)

| Métrica | Meta exploratória |
|---|---|
| Perfis publicados | 30 (5+ por categoria e região) |
| Acessos pelo QR | 100 |
| Contatos pelo WhatsApp | 10 |
| Contratações confirmadas pelas duas partes | 3 |
| Destaques ou vagas pagas | 2 |
| Entrevistas | 5 profissionais + 5 contratantes |

São metas para aprender, não previsões.

## Depois do piloto (backlog)
- Novas categorias e regiões, só onde houver densidade.
- Repasse automático para motoristas.
- Verificação nível 3 (antecedentes) para cuidadores.
- Registro da marca NaRota no INPI.
- App instalável (PWA) se o uso recorrente justificar.
