-- NaRota: modelo de dados inicial
-- Rodar no Supabase: SQL Editor > colar e executar (ou `supabase db push`).
-- Depois, opcionalmente, rode supabase/seed.sql para ter dados de exemplo.

create extension if not exists "pgcrypto";

-- Tipos ----------------------------------------------------------------------
create type status_perfil as enum ('em_revisao', 'publicado', 'oculto');
create type status_oportunidade as enum ('em_revisao', 'aberta', 'preenchida', 'encerrada', 'oculta');
create type estado_contato as enum ('aberto', 'fechou', 'ainda_nao', 'nao_fechou', 'sem_resposta');
create type papel_avaliado as enum ('profissional', 'contratante');
create type status_moderacao as enum ('pendente', 'publicada', 'oculta');
create type status_pagamento as enum ('pendente', 'pago', 'cancelado', 'reembolsado');

-- Catálogos ------------------------------------------------------------------
create table categorias (
  id     smallserial primary key,
  slug   text unique not null,
  nome   text not null,
  ativa  boolean not null default true
);

create table regioes (
  id     smallserial primary key,
  slug   text unique not null,
  nome   text not null,
  ativa  boolean not null default true
);

-- Motoristas parceiros (origem do QR) ---------------------------------------
create table motoristas (
  id         uuid primary key default gen_random_uuid(),
  codigo     text unique not null check (codigo ~ '^[A-Z0-9_-]{2,32}$'),
  nome       text not null,
  telefone   text,
  ativo      boolean not null default true,
  criado_em  timestamptz not null default now()
);

-- Visitas vindas de um QR (agregadas; não identificam o visitante)
create table acessos_qr (
  id            bigserial primary key,
  motorista_id  uuid not null references motoristas(id) on delete cascade,
  criado_em     timestamptz not null default now()
);

-- Usuários -------------------------------------------------------------------
-- Identificados pelo telefone (WhatsApp). `auth_id` liga à conta do Supabase
-- Auth quando a pessoa fizer login; no piloto, dá para publicar antes disso
-- e o conteúdo passa por revisão.
create table usuarios (
  id                 uuid primary key default gen_random_uuid(),
  auth_id            uuid unique references auth.users(id) on delete set null,
  nome_publico       text not null check (char_length(nome_publico) between 2 and 60),
  telefone           text unique not null check (telefone ~ '^[0-9]{12,13}$'),  -- 55 + DDD + número
  aceitou_termos_em  timestamptz,
  ativo              boolean not null default true,
  origem_motorista   uuid references motoristas(id),
  criado_em          timestamptz not null default now()
);

-- Perfil profissional --------------------------------------------------------
create table perfis (
  id                  uuid primary key default gen_random_uuid(),
  usuario_id          uuid not null references usuarios(id) on delete cascade,
  categoria_id        smallint not null references categorias(id),
  tipo                text not null default 'servicos' check (tipo in ('servicos', 'trabalho')),
  titulo              text not null check (char_length(titulo) <= 120),
  descricao           text not null check (char_length(descricao) <= 1500),
  servicos            text[] not null default '{}',
  dias                text[] not null default '{}'
                      check (dias <@ array['seg','ter','qua','qui','sex','sab','dom']),
  preco_min_centavos  integer check (preco_min_centavos >= 0),
  preco_max_centavos  integer,
  unidade_preco       text not null default 'por diária',
  -- 0 nenhum · 1 telefone · 2 documento + selfie · 3 antecedentes
  nivel_verificacao   smallint not null default 0 check (nivel_verificacao between 0 and 3),
  gerado_por_ia       boolean not null default false,
  status              status_perfil not null default 'em_revisao',
  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now(),
  check (preco_max_centavos is null or preco_min_centavos is null or preco_max_centavos >= preco_min_centavos)
);

create table perfil_regioes (
  perfil_id  uuid references perfis(id) on delete cascade,
  regiao_id  smallint references regioes(id),
  primary key (perfil_id, regiao_id)
);

-- Oportunidades (diárias, freelas, vagas) ------------------------------------
create table oportunidades (
  id                    uuid primary key default gen_random_uuid(),
  contratante_id        uuid not null references usuarios(id) on delete cascade,
  contratante_nome      text not null,          -- "Buffet X", "Família na Asa Sul"
  categoria_id          smallint not null references categorias(id),
  regiao_id             smallint not null references regioes(id),
  titulo                text not null check (char_length(titulo) <= 120),
  descricao             text not null check (char_length(descricao) <= 1500),
  quando                text not null,          -- texto livre: "Sábado, 05/12, 18h às 0h"
  remuneracao_centavos  integer check (remuneracao_centavos >= 0),
  unidade               text not null default 'por diária',
  requisitos            text,
  status                status_oportunidade not null default 'em_revisao',
  criado_em             timestamptz not null default now()
);

-- Pedido de contato: criado ao tocar em "Chamar no WhatsApp" -----------------
create table pedidos_contato (
  id                    uuid primary key default gen_random_uuid(),
  perfil_id             uuid references perfis(id) on delete set null,
  oportunidade_id       uuid references oportunidades(id) on delete set null,
  motorista_id          uuid references motoristas(id),
  estado_contratante    estado_contato not null default 'aberto',
  estado_profissional   estado_contato not null default 'aberto',
  perguntar_em          timestamptz not null default now() + interval '2 days',
  perguntado_em         timestamptz,
  criado_em             timestamptz not null default now(),
  check (perfil_id is not null or oportunidade_id is not null)
);

-- Avaliação bilateral (ligada ao pedido confirmado) --------------------------
create table avaliacoes (
  id           uuid primary key default gen_random_uuid(),
  pedido_id    uuid not null references pedidos_contato(id) on delete cascade,
  papel        papel_avaliado not null,   -- quem está sendo avaliado
  autor_rotulo text not null check (char_length(autor_rotulo) <= 60),  -- "Ana, Águas Claras"
  nota         smallint not null check (nota between 1 and 5),
  criterios    text[] not null default '{}',
  comentario   text check (char_length(comentario) <= 1000),
  resposta     text check (char_length(resposta) <= 1000),
  moderacao    status_moderacao not null default 'pendente',
  criado_em    timestamptz not null default now(),
  unique (pedido_id, papel)
);

-- Destaque pago (perfil ou vaga) ---------------------------------------------
create table destaques (
  id               uuid primary key default gen_random_uuid(),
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
  alvo_tipo   text not null check (alvo_tipo in ('perfil', 'oportunidade', 'avaliacao', 'outro')),
  alvo_id     uuid,
  motivo      text not null,
  detalhe     text check (char_length(detalhe) <= 1000),
  resolvida   boolean not null default false,
  criado_em   timestamptz not null default now()
);

-- Índices --------------------------------------------------------------------
create index on perfis (categoria_id) where status = 'publicado';
create index on perfis using gin (dias);
create index on perfil_regioes (regiao_id);
create index on oportunidades (categoria_id, regiao_id) where status = 'aberta';
create index on pedidos_contato (perguntar_em) where perguntado_em is null;
create index on acessos_qr (motorista_id, criado_em);
create index on destaques (perfil_id) where pagamento = 'pago';

-- Visões usadas pelo site -----------------------------------------------------
-- Uma avaliação só aparece quando o contratante confirmou que fechou, foi
-- aprovada na moderação e (as duas partes avaliaram OU passaram 14 dias).
create view vw_avaliacoes_publicas with (security_invoker = on) as
select a.*, p.perfil_id, p.oportunidade_id
from avaliacoes a
join pedidos_contato p on p.id = a.pedido_id
where a.moderacao = 'publicada'
  and p.estado_contratante = 'fechou'
  and (
    a.criado_em < now() - interval '14 days'
    or exists (select 1 from avaliacoes b where b.pedido_id = a.pedido_id and b.papel <> a.papel)
  );

create view vw_perfis with (security_invoker = on) as
select
  pf.id,
  pf.status,
  pf.tipo,
  u.nome_publico                                   as nome,
  u.telefone                                       as whatsapp,
  c.slug                                           as categoria,
  pf.titulo,
  pf.descricao,
  pf.servicos,
  coalesce((select array_agg(r.slug order by r.id)
            from perfil_regioes pr join regioes r on r.id = pr.regiao_id
            where pr.perfil_id = pf.id), '{}')     as regioes,
  pf.dias,
  pf.preco_min_centavos,
  pf.preco_max_centavos,
  pf.unidade_preco,
  pf.nivel_verificacao,
  (select max(d.fim) from destaques d
    where d.perfil_id = pf.id and d.pagamento = 'pago')            as destaque_ate,
  (select count(*) from pedidos_contato pc
    where pc.perfil_id = pf.id and pc.estado_contratante = 'fechou') as contratado_por_vizinhos,
  (select round(avg(a.nota)::numeric, 2) from vw_avaliacoes_publicas a
    where a.perfil_id = pf.id and a.papel = 'profissional')        as nota_media,
  (select count(*) from vw_avaliacoes_publicas a
    where a.perfil_id = pf.id and a.papel = 'profissional')        as num_avaliacoes,
  pf.criado_em
from perfis pf
join usuarios u on u.id = pf.usuario_id and u.ativo
join categorias c on c.id = pf.categoria_id;

create view vw_oportunidades with (security_invoker = on) as
select
  o.id, o.status, o.contratante_nome, u.telefone as whatsapp,
  c.slug as categoria, r.slug as regiao,
  o.titulo, o.descricao, o.quando, o.remuneracao_centavos, o.unidade, o.requisitos,
  exists (select 1 from destaques d where d.oportunidade_id = o.id and d.pagamento = 'pago'
          and d.fim > now()) as destaque,
  o.criado_em
from oportunidades o
join usuarios u on u.id = o.contratante_id and u.ativo
join categorias c on c.id = o.categoria_id
join regioes r on r.id = o.regiao_id;

-- Funções ------------------------------------------------------------------------
-- Registra um acesso vindo do QR de um motorista (chamada pelo middleware).
create function registrar_acesso_qr(p_codigo text) returns void
language sql security definer set search_path = public as $$
  insert into acessos_qr (motorista_id)
  select id from motoristas where codigo = upper(p_codigo) and ativo;
$$;

-- Métricas semanais do painel do motorista (últimas 8 semanas).
create function metricas_motorista(p_codigo text)
returns table (semana date, acessos bigint, cadastros bigint, contatos bigint)
language sql stable security definer set search_path = public as $$
  with m as (select id from motoristas where codigo = upper(p_codigo)),
  semanas as (
    select generate_series(date_trunc('week', now()) - interval '7 weeks', date_trunc('week', now()), interval '1 week')::date as semana
  )
  select s.semana,
    (select count(*) from acessos_qr a, m where a.motorista_id = m.id and date_trunc('week', a.criado_em)::date = s.semana),
    (select count(*) from usuarios u, m where u.origem_motorista = m.id and date_trunc('week', u.criado_em)::date = s.semana),
    (select count(*) from pedidos_contato p, m where p.motorista_id = m.id and date_trunc('week', p.criado_em)::date = s.semana)
  from semanas s
  order by s.semana;
$$;

-- Segurança (Row Level Security) ---------------------------------------------
-- O site acessa o banco pelo servidor, com a chave de serviço. As políticas
-- abaixo garantem que a chave pública (anon) só leia o que é público.
alter table categorias      enable row level security;
alter table regioes         enable row level security;
alter table motoristas      enable row level security;
alter table acessos_qr      enable row level security;
alter table usuarios        enable row level security;
alter table perfis          enable row level security;
alter table perfil_regioes  enable row level security;
alter table oportunidades   enable row level security;
alter table pedidos_contato enable row level security;
alter table avaliacoes      enable row level security;
alter table destaques       enable row level security;
alter table denuncias       enable row level security;

create policy "categorias publicas" on categorias for select using (ativa);
create policy "regioes publicas" on regioes for select using (ativa);
create policy "perfis publicados" on perfis for select using (status = 'publicado');
create policy "regioes de perfis publicados" on perfil_regioes for select using (
  exists (select 1 from perfis p where p.id = perfil_id and p.status = 'publicado')
);
create policy "oportunidades abertas" on oportunidades for select using (status = 'aberta');

-- As visões expõem o telefone: só o servidor (service_role) lê.
revoke all on vw_perfis, vw_oportunidades, vw_avaliacoes_publicas from anon, authenticated;
revoke execute on function registrar_acesso_qr(text), metricas_motorista(text) from public, anon, authenticated;

-- O servidor do site (service_role) acessa tudo. Necessário quando o projeto é
-- criado sem "Grant API access to new tables automatically".
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on function registrar_acesso_qr(text), metricas_motorista(text) to service_role;

-- Categorias e regiões do piloto ----------------------------------------------
insert into categorias (slug, nome) values
  ('diarista', 'Diarista e limpeza'),
  ('reparos', 'Reparos residenciais'),
  ('eventos', 'Eventos e gastronomia'),
  ('cuidados', 'Cuidados');

insert into regioes (slug, nome) values
  ('aguas-claras', 'Águas Claras'),
  ('asa-sul', 'Asa Sul'),
  ('asa-norte', 'Asa Norte'),
  ('taguatinga', 'Taguatinga');
