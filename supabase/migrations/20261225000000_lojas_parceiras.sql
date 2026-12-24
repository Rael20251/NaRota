-- NaRota (25/12/2026): lojas parceiras (publicidade marcada como "Apoio").
-- Só cria tabelas novas. Aplicar antes de publicar o código: sem ela nenhuma loja aparece e o pedido de interesse dá erro.
-- Pode rodar mais de uma vez.

create table if not exists lojas (
  id              uuid primary key default gen_random_uuid(),
  -- Chave do link do relatório e do pagamento (/parceiro/<token>). Só a loja recebe.
  token           uuid not null unique default gen_random_uuid(),
  slug            text unique check (slug ~ '^[a-z0-9-]{2,34}$'),
  status          text not null default 'interesse' check (status in ('interesse', 'ativa', 'pausada', 'encerrada')),
  nome            text not null check (char_length(nome) between 2 and 60),
  responsavel     text check (char_length(responsavel) <= 60),
  telefone        text not null,
  email           text check (char_length(email) <= 120),
  ramo            text not null check (ramo ~ '^[a-z0-9-]{2,30}$'),
  regioes         text[] not null check (cardinality(regioes) between 1 and 3),
  endereco        text check (char_length(endereco) <= 140),
  descricao       text check (char_length(descricao) <= 240),
  oferta          text check (char_length(oferta) <= 120),
  logo            text,
  preco_centavos  integer not null default 9900 check (preco_centavos between 100 and 1000000),
  ativa_ate       timestamptz,
  aviso_fim_em    timestamptz,
  origem          text,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  check (status <> 'ativa' or (slug is not null and ativa_ate is not null))
);
create index if not exists lojas_status on lojas (status, ativa_ate);

-- Números por dia, sem identificar quem viu: vezes que apareceu, aberturas da página e toques no WhatsApp.
create table if not exists lojas_dia (
  loja_id   uuid not null references lojas(id) on delete cascade,
  dia       date not null,
  vistas    integer not null default 0,
  aberturas integer not null default 0,
  chamadas  integer not null default 0,
  primary key (loja_id, dia)
);

create table if not exists lojas_pagamentos (
  id              uuid primary key default gen_random_uuid(),
  loja_id         uuid not null references lojas(id) on delete cascade,
  valor_centavos  integer not null,
  dias            smallint not null default 30,
  pagamento       text not null default 'pendente' check (pagamento in ('pendente', 'pago', 'cancelado', 'reembolsado')),
  provedor_id     text unique,
  pix_copia_cola  text,
  pix_qr_base64   text,
  pix_expira_em   timestamptz,
  inicio          timestamptz,
  fim             timestamptz,
  pago_em         timestamptz,
  criado_em       timestamptz not null default now()
);
create index if not exists lojas_pagamentos_loja on lojas_pagamentos (loja_id, criado_em);

alter table lojas enable row level security;
alter table lojas_dia enable row level security;
alter table lojas_pagamentos enable row level security;
revoke all on lojas, lojas_dia, lojas_pagamentos from anon, authenticated;
grant all on lojas, lojas_dia, lojas_pagamentos to service_role;

-- Uma loja de cada ramo por região. A loja ativa segura o lugar até a equipe pausar ou encerrar.
create or replace function conferir_loja_unica() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.status = 'ativa' then
    perform pg_advisory_xact_lock(hashtext('loja:' || new.ramo));
    if exists (select 1 from lojas where id <> new.id and status = 'ativa' and ramo = new.ramo and regioes && new.regioes) then
      raise exception 'loja_ocupada: já existe loja deste ramo em uma das regiões' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists loja_unica on lojas;
create trigger loja_unica before insert or update of status, ramo, regioes on lojas
  for each row execute function conferir_loja_unica();

create or replace function contar_loja(p_lojas uuid[], p_tipo text) returns void
language sql security definer set search_path = public as $$
  insert into lojas_dia as d (loja_id, dia, vistas, aberturas, chamadas)
  select l.id, (now() at time zone 'America/Sao_Paulo')::date, (p_tipo = 'vista')::int, (p_tipo = 'abertura')::int, (p_tipo = 'chamada')::int
  from lojas l where l.id = any(p_lojas) and l.status = 'ativa' and p_tipo in ('vista', 'abertura', 'chamada')
  on conflict (loja_id, dia) do update
    set vistas = d.vistas + excluded.vistas, aberturas = d.aberturas + excluded.aberturas, chamadas = d.chamadas + excluded.chamadas;
$$;

-- Pix confirmado: soma os dias ao fim atual. Chamadas repetidas não fazem nada.
create or replace function ativar_pagamento_loja(p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare p lojas_pagamentos%rowtype; comeco timestamptz;
begin
  select * into p from lojas_pagamentos where id = p_id for update;
  if not found or p.pagamento <> 'pendente' then return false; end if;
  select greatest(now(), coalesce(ativa_ate, now())) into comeco from lojas where id = p.loja_id for update;
  update lojas_pagamentos set pagamento = 'pago', pago_em = now(), inicio = comeco, fim = comeco + make_interval(days => p.dias) where id = p_id;
  update lojas set ativa_ate = comeco + make_interval(days => p.dias), aviso_fim_em = null, atualizado_em = now() where id = p.loja_id;
  return true;
end $$;

-- Pix devolvido: tira os dias que ele tinha somado.
create or replace function estornar_pagamento_loja(p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare p lojas_pagamentos%rowtype;
begin
  select * into p from lojas_pagamentos where id = p_id for update;
  if not found or p.pagamento <> 'pago' then return false; end if;
  update lojas_pagamentos set pagamento = 'reembolsado' where id = p_id;
  update lojas set ativa_ate = ativa_ate - make_interval(days => p.dias), atualizado_em = now() where id = p.loja_id;
  return true;
end $$;

-- Números do relatório da loja: últimos 30 dias e total, com quem chegou pelo QR do cartaz (origem loja-<slug>).
create or replace function relatorio_loja(p_loja uuid)
returns table (vistas_30d bigint, aberturas_30d bigint, chamadas_30d bigint, vistas bigint, aberturas bigint, chamadas bigint,
               cartaz_30d bigint, cartaz bigint, anuncios bigint)
language sql stable security definer set search_path = public as $$
  with l as (select id, 'loja-' || slug as origem from lojas where id = p_loja),
  corte as (select (now() at time zone 'America/Sao_Paulo')::date - 29 as dia),
  d as (
    select coalesce(sum(x.vistas) filter (where x.dia >= corte.dia), 0) v30, coalesce(sum(x.aberturas) filter (where x.dia >= corte.dia), 0) a30,
           coalesce(sum(x.chamadas) filter (where x.dia >= corte.dia), 0) c30,
           coalesce(sum(x.vistas), 0) v, coalesce(sum(x.aberturas), 0) a, coalesce(sum(x.chamadas), 0) c
    from corte left join lojas_dia x on x.loja_id = p_loja
  ),
  q as (
    select count(o.id) filter (where o.novo and o.criado_em >= now() - interval '30 days') q30, count(o.id) filter (where o.novo) q
    from l left join acessos_origem o on o.origem = l.origem
  ),
  n as (
    select count(distinct pf.id) n from l join usuarios u on u.origem = l.origem join perfis pf on pf.usuario_id = u.id and pf.status = 'publicado'
  )
  select d.v30, d.a30, d.c30, d.v, d.a, d.c, q.q30, q.q, n.n from d, q, n where exists (select 1 from l);
$$;

revoke execute on function contar_loja(uuid[], text), ativar_pagamento_loja(uuid), estornar_pagamento_loja(uuid), relatorio_loja(uuid), conferir_loja_unica()
  from public, anon, authenticated;
grant execute on function contar_loja(uuid[], text), ativar_pagamento_loja(uuid), estornar_pagamento_loja(uuid), relatorio_loja(uuid)
  to service_role;

-- Logos das lojas: bucket público próprio (o bucket "fotos" tem uma limpeza diária que apagaria estes arquivos).
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('lojas', 'lojas', true, 524288, array['image/jpeg', 'image/webp'])
    on conflict (id) do nothing;
  end if;
end $$;
