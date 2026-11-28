-- NaRota: modelo de dados inicial (issue 1.1)
-- Rodar no Supabase: SQL Editor > colar e executar, ou `supabase db push`.

create extension if not exists "pgcrypto";

-- Tipos ----------------------------------------------------------------------
create type status_perfil as enum ('rascunho', 'publicado', 'oculto');
create type status_oportunidade as enum ('aberta', 'preenchida', 'encerrada', 'oculta');
create type estado_contato as enum ('aberto', 'fechou', 'nao_fechou', 'sem_resposta');
create type papel_avaliado as enum ('profissional', 'contratante');
create type status_moderacao as enum ('pendente', 'publicada', 'oculta');
create type status_pagamento as enum ('pendente', 'pago', 'cancelado', 'reembolsado');

-- Catálogos ------------------------------------------------------------------
create table categorias (
  id          smallserial primary key,
  slug        text unique not null,
  nome        text not null,
  ativa       boolean not null default true
);

create table regioes (
  id          smallserial primary key,
  slug        text unique not null,
  nome        text not null,
  ativa       boolean not null default true
);

-- Motoristas parceiros (origem do QR) ---------------------------------------
create table motoristas (
  id          uuid primary key default gen_random_uuid(),
  codigo      text unique not null check (codigo ~ '^[A-Z0-9_-]{2,32}$'),
  nome        text not null,
  telefone    text,
  ativo       boolean not null default true,
  criado_em   timestamptz not null default now()
);

-- Visitas vindas de um QR (dados agregáveis, sem identificar o visitante)
create table acessos_qr (
  id           bigserial primary key,
  motorista_id uuid not null references motoristas(id) on delete cascade,
  caminho      text,
  criado_em    timestamptz not null default now()
);

-- Usuários -------------------------------------------------------------------
-- 1 linha por conta do Supabase Auth (login por telefone).
create table usuarios (
  id                 uuid primary key references auth.users(id) on delete cascade,
  nome_publico       text not null,
  telefone           text not null,
  email              text,
  oferece_servicos   boolean not null default false,
  procura_trabalho   boolean not null default false,
  contrata           boolean not null default false,
  aceitou_termos_em  timestamptz,
  ativo              boolean not null default true,
  origem_motorista   uuid references motoristas(id),
  criado_em          timestamptz not null default now()
);

-- Perfil profissional --------------------------------------------------------
create table perfis (
  id                 uuid primary key default gen_random_uuid(),
  usuario_id         uuid not null references usuarios(id) on delete cascade,
  categoria_id       smallint not null references categorias(id),
  titulo             text not null,
  descricao          text not null,
  servicos           text[] not null default '{}',
  disponibilidade    jsonb not null default '{}'::jsonb,   -- ex.: {"seg": true, "qua": true}
  preco_min_centavos integer check (preco_min_centavos >= 0),
  preco_max_centavos integer,
  -- 0 nenhum · 1 telefone · 2 documento + selfie · 3 antecedentes
  nivel_verificacao  smallint not null default 0 check (nivel_verificacao between 0 and 3),
  gerado_por_ia      boolean not null default false,
  status             status_perfil not null default 'rascunho',
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now(),
  check (preco_max_centavos is null or preco_min_centavos is null or preco_max_centavos >= preco_min_centavos)
);

create table perfil_regioes (
  perfil_id  uuid references perfis(id) on delete cascade,
  regiao_id  smallint references regioes(id),
  primary key (perfil_id, regiao_id)
);

-- Oportunidades (diárias, freelas, vagas) ------------------------------------
create table oportunidades (
  id                 uuid primary key default gen_random_uuid(),
  contratante_id     uuid not null references usuarios(id) on delete cascade,
  categoria_id       smallint not null references categorias(id),
  regiao_id          smallint not null references regioes(id),
  titulo             text not null,
  descricao          text not null,
  inicio             timestamptz,
  fim                timestamptz,
  remuneracao_centavos integer check (remuneracao_centavos >= 0),
  requisitos         text,
  status             status_oportunidade not null default 'aberta',
  criado_em          timestamptz not null default now()
);

-- Pedido de contato: criado ao tocar em "Chamar no WhatsApp" -----------------
create table pedidos_contato (
  id               uuid primary key default gen_random_uuid(),
  perfil_id        uuid references perfis(id) on delete set null,
  oportunidade_id  uuid references oportunidades(id) on delete set null,
  interessado_id   uuid references usuarios(id) on delete set null,
  motorista_id     uuid references motoristas(id),
  estado           estado_contato not null default 'aberto',
  perguntar_em     timestamptz not null default now() + interval '2 days',  -- "Fechou?"
  criado_em        timestamptz not null default now(),
  check (perfil_id is not null or oportunidade_id is not null)
);

-- Contratação confirmada pelas duas partes -----------------------------------
create table contratacoes (
  id                       uuid primary key default gen_random_uuid(),
  pedido_id                uuid unique references pedidos_contato(id) on delete set null,
  contratante_id           uuid not null references usuarios(id),
  profissional_id          uuid not null references usuarios(id),
  data_servico             date,
  confirmado_contratante   boolean not null default false,
  confirmado_profissional  boolean not null default false,
  compareceu               boolean,   -- para diárias
  criado_em                timestamptz not null default now(),
  check (contratante_id <> profissional_id)
);

-- Avaliação bilateral --------------------------------------------------------
create table avaliacoes (
  id               uuid primary key default gen_random_uuid(),
  contratacao_id   uuid not null references contratacoes(id) on delete cascade,
  autor_id         uuid not null references usuarios(id),
  destinatario_id  uuid not null references usuarios(id),
  papel            papel_avaliado not null,
  nota             smallint not null check (nota between 1 and 5),
  criterios        jsonb not null default '{}'::jsonb,  -- ex.: {"pontualidade": true}
  comentario       text check (char_length(comentario) <= 1000),
  resposta         text check (char_length(resposta) <= 1000),
  moderacao        status_moderacao not null default 'pendente',
  publicar_em      timestamptz,   -- quando as duas partes avaliarem ou após 14 dias
  criado_em        timestamptz not null default now(),
  unique (contratacao_id, autor_id),
  check (autor_id <> destinatario_id)
);

-- Destaque pago (perfil ou vaga) ---------------------------------------------
create table destaques (
  id               uuid primary key default gen_random_uuid(),
  comprador_id     uuid not null references usuarios(id),
  perfil_id        uuid references perfis(id) on delete cascade,
  oportunidade_id  uuid references oportunidades(id) on delete cascade,
  produto          text not null check (produto in ('perfil_7d', 'perfil_30d', 'vaga')),
  valor_centavos   integer not null check (valor_centavos >= 0),
  inicio           timestamptz,
  fim              timestamptz,
  pagamento        status_pagamento not null default 'pendente',
  motorista_id     uuid references motoristas(id),   -- para o repasse
  criado_em        timestamptz not null default now(),
  check ((perfil_id is null) <> (oportunidade_id is null))
);

-- Denúncias ------------------------------------------------------------------
create table denuncias (
  id          uuid primary key default gen_random_uuid(),
  autor_id    uuid references usuarios(id) on delete set null,
  alvo_tipo   text not null check (alvo_tipo in ('perfil', 'oportunidade', 'avaliacao', 'usuario')),
  alvo_id     uuid not null,
  motivo      text not null,
  resolvida   boolean not null default false,
  criado_em   timestamptz not null default now()
);

-- Índices --------------------------------------------------------------------
create index on perfis (categoria_id) where status = 'publicado';
create index on perfil_regioes (regiao_id);
create index on oportunidades (categoria_id, regiao_id) where status = 'aberta';
create index on pedidos_contato (perguntar_em) where estado = 'aberto';
create index on acessos_qr (motorista_id, criado_em);

-- Segurança (Row Level Security) ---------------------------------------------
-- Leitura pública só do que está publicado; cada usuário edita o que é seu.
-- Tabelas sem política (motoristas, acessos_qr, pedidos_contato, contratacoes,
-- destaques, denuncias) só são acessadas pelo servidor com a service role.
alter table categorias      enable row level security;
alter table regioes         enable row level security;
alter table motoristas      enable row level security;
alter table acessos_qr      enable row level security;
alter table usuarios        enable row level security;
alter table perfis          enable row level security;
alter table perfil_regioes  enable row level security;
alter table oportunidades   enable row level security;
alter table pedidos_contato enable row level security;
alter table contratacoes    enable row level security;
alter table avaliacoes      enable row level security;
alter table destaques       enable row level security;
alter table denuncias       enable row level security;

create policy "catalogo publico" on categorias for select using (ativa);
create policy "regioes publicas" on regioes for select using (ativa);

create policy "ver proprio usuario" on usuarios for select using (auth.uid() = id);
create policy "criar proprio usuario" on usuarios for insert with check (auth.uid() = id);
create policy "editar proprio usuario" on usuarios for update using (auth.uid() = id);

create policy "perfis publicados" on perfis for select using (status = 'publicado' or auth.uid() = usuario_id);
create policy "criar proprio perfil" on perfis for insert with check (auth.uid() = usuario_id);
create policy "editar proprio perfil" on perfis for update using (auth.uid() = usuario_id);

create policy "regioes de perfis visiveis" on perfil_regioes for select using (
  exists (select 1 from perfis p where p.id = perfil_id and (p.status = 'publicado' or p.usuario_id = auth.uid()))
);
create policy "gerir regioes do proprio perfil" on perfil_regioes for all using (
  exists (select 1 from perfis p where p.id = perfil_id and p.usuario_id = auth.uid())
);

create policy "oportunidades abertas" on oportunidades for select using (status = 'aberta' or auth.uid() = contratante_id);
create policy "criar propria oportunidade" on oportunidades for insert with check (auth.uid() = contratante_id);
create policy "editar propria oportunidade" on oportunidades for update using (auth.uid() = contratante_id);

create policy "avaliacoes publicadas" on avaliacoes for select using (
  (moderacao = 'publicada' and publicar_em <= now()) or auth.uid() = autor_id
);

-- Dados iniciais do piloto ---------------------------------------------------
insert into categorias (slug, nome) values
  ('diarista', 'Diarista e limpeza'),
  ('reparos', 'Reparos residenciais');

insert into regioes (slug, nome) values
  ('aguas-claras', 'Águas Claras'),
  ('asa-sul', 'Asa Sul');
