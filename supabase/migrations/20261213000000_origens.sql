-- NaRota: de onde chegam as pessoas (Instagram, cartaz, grupo de WhatsApp, Google...).
--
-- 1. Links com etiqueta (/?o=instagram) e sites que mandam visitas (Google, Instagram, Facebook...)
--    viram uma "origem". Cada chegada é contada em acessos_origem, igual ao QR do motorista:
--    só a origem e se é uma pessoa nova. Não guardamos IP, aparelho nem nada que identifique a pessoa.
-- 2. Leituras repetidas do mesmo lugar (mais de 6 por hora na mesma origem) não inflam o número.
-- 3. A conta criada guarda a origem (usuarios.origem), para saber quais divulgações trazem cadastros.
-- 4. origens_resumo() junta tudo para o painel do /admin, incluindo o QR dos motoristas e "direto".
-- Pode rodar mais de uma vez (idempotente).

create table if not exists acessos_origem (
  id         bigserial primary key,
  origem     text not null check (origem ~ '^[a-z0-9-]{2,40}$'),
  novo       boolean not null default true,
  criado_em  timestamptz not null default now()
);
create index if not exists acessos_origem_origem_dia on acessos_origem (origem, criado_em);
alter table acessos_origem enable row level security;
revoke all on acessos_origem from anon, authenticated;
grant all on acessos_origem to service_role;
grant usage on sequence acessos_origem_id_seq to service_role;

alter table usuarios add column if not exists origem text check (origem ~ '^[a-z0-9-]{2,40}$');

create or replace function registrar_acesso_origem(p_origem text, p_novo boolean, p_chave text)
returns void
language plpgsql security definer set search_path = public as $$
declare o text := lower(p_origem);
begin
  if o is null or o !~ '^[a-z0-9-]{2,40}$' then return; end if;
  if p_chave is not null and not permitir_tentativa(left('origem:' || o || ':' || p_chave, 120), 6, 60) then return; end if;
  insert into acessos_origem (origem, novo) values (o, coalesce(p_novo, true));
end $$;
revoke execute on function registrar_acesso_origem(text, boolean, text) from public, anon, authenticated;
grant execute on function registrar_acesso_origem(text, boolean, text) to service_role;

-- Por origem: chegadas, pessoas novas, contas criadas e anúncios publicados, nos últimos 7 dias e no total.
-- Conta criada pelo QR do motorista entra como "qr-motorista"; sem nenhuma origem, como "direto".
create or replace function origens_resumo()
returns table (origem text, acessos bigint, acessos_7d bigint, pessoas bigint, pessoas_7d bigint, contas bigint, contas_7d bigint, anuncios bigint)
language sql stable security definer set search_path = public as $$
  with corte as (select now() - interval '7 days' t),
  a as (
    select a.origem o, count(*) acessos, count(*) filter (where a.criado_em >= (select t from corte)) acessos_7d,
           count(*) filter (where a.novo) pessoas, count(*) filter (where a.novo and a.criado_em >= (select t from corte)) pessoas_7d
    from acessos_origem a group by 1
    union all
    select 'qr-motorista', count(*), count(*) filter (where q.criado_em >= (select t from corte)),
           count(*) filter (where q.novo), count(*) filter (where q.novo and q.criado_em >= (select t from corte))
    from acessos_qr q
  ),
  u as (
    select case when u.origem_motorista is not null then 'qr-motorista' else coalesce(u.origem, 'direto') end o,
           count(*) contas, count(*) filter (where u.criado_em >= (select t from corte)) contas_7d,
           count(p.id) anuncios
    from usuarios u
    left join lateral (select id from perfis where usuario_id = u.id and status = 'publicado' limit 1) p on true
    group by 1
  )
  select coalesce(a.o, u.o), coalesce(a.acessos, 0), coalesce(a.acessos_7d, 0), coalesce(a.pessoas, 0), coalesce(a.pessoas_7d, 0),
         coalesce(u.contas, 0), coalesce(u.contas_7d, 0), coalesce(u.anuncios, 0)
  from a full join u on u.o = a.o
  order by 6 desc, 2 desc;
$$;
revoke execute on function origens_resumo() from public, anon, authenticated;
grant execute on function origens_resumo() to service_role;
