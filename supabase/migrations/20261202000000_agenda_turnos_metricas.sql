-- NaRota: novas profissões, turnos de atendimento, agenda do profissional,
-- contagem de buscas e números do painel do admin (29/11/2026).

-- Novas profissões --------------------------------------------------------------------
insert into categorias (slug, nome) values
  ('advogado', 'Advogado(a)'),
  ('contador', 'Contador e MEI'),
  ('despachante', 'Despachante e documentos'),
  ('fotografo', 'Fotografia e vídeo'),
  ('personal', 'Personal trainer e saúde')
on conflict (slug) do nothing;

-- Turnos em que o profissional atende (manhã, tarde, noite) ----------------------------
alter table perfis add column if not exists turnos text[] not null default '{}';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'perfis_turnos_validos') then
    alter table perfis add constraint perfis_turnos_validos check (turnos <@ array['manha', 'tarde', 'noite']);
  end if;
end $$;

-- Visão do perfil: igual à anterior, com os turnos no fim ------------------------------
create or replace view vw_perfis with (security_invoker = on) as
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
  pf.criado_em,
  pf.pausado,
  coalesce((select array_agg(f.caminho order by f.criado_em)
            from perfil_fotos f where f.perfil_id = pf.id and f.status = 'aprovada'), '{}') as fotos,
  (select count(*) from pedidos_contato pc
    where pc.compareceu is true
      and (pc.perfil_id = pf.id or (pc.oportunidade_id is not null and pc.usuario_id = pf.usuario_id))) as compareceu_vezes,
  (select count(*) from pedidos_contato pc
    where pc.compareceu is not null
      and (pc.perfil_id = pf.id or (pc.oportunidade_id is not null and pc.usuario_id = pf.usuario_id))) as comparecimento_total,
  (select count(*) from vw_avaliacoes_publicas a
    where a.perfil_id = pf.id and a.papel = 'profissional' and 'Respondeu rápido' = any(a.criterios)) as responde_rapido,
  pf.usuario_id,
  pf.turnos
from perfis pf
join usuarios u on u.id = pf.usuario_id and u.ativo
join categorias c on c.id = pf.categoria_id;

-- Agenda do profissional ----------------------------------------------------------------
-- Compromissos que o próprio profissional anota (só ele vê). Lembrete na véspera pelo cron diário.
create table if not exists agenda_itens (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid not null references usuarios(id) on delete cascade,
  dia         date not null,
  turno       text not null check (turno in ('manha', 'tarde', 'noite')),
  hora        text check (hora ~ '^[0-2][0-9]:[0-5][0-9]$'),
  cliente     text check (char_length(cliente) <= 60),
  local       text check (char_length(local) <= 80),
  observacao  text check (char_length(observacao) <= 300),
  pedido_id   uuid references pedidos_contato(id) on delete set null,
  criado_em   timestamptz not null default now()
);
create index if not exists agenda_usuario_dia on agenda_itens (usuario_id, dia);
create index if not exists agenda_dia on agenda_itens (dia);

-- Buscas por dia (só contagem: não guarda o texto digitado nem quem buscou) --------------
create table if not exists buscas_dia (
  dia        date not null default (now() at time zone 'America/Sao_Paulo')::date,
  categoria  text not null default '',
  regiao     text not null default '',
  com_texto  boolean not null default false,
  total      integer not null default 0,
  primary key (dia, categoria, regiao, com_texto)
);

create or replace function registrar_busca(p_categoria text, p_regiao text, p_com_texto boolean) returns void
language sql security definer set search_path = public as $$
  insert into buscas_dia (dia, categoria, regiao, com_texto, total)
  values ((now() at time zone 'America/Sao_Paulo')::date, coalesce(left(p_categoria, 40), ''), coalesce(left(p_regiao, 40), ''), coalesce(p_com_texto, false), 1)
  on conflict (dia, categoria, regiao, com_texto) do update set total = buscas_dia.total + 1;
$$;

-- Painel dos motoristas: tudo que veio pelo QR de cada um (base para a comissão) ---------
create or replace function painel_motoristas()
returns table (
  codigo text, nome text, status text, criado_em timestamptz,
  acessos bigint, acessos_30d bigint, cadastros bigint, contatos bigint,
  pagamentos bigint, receita_centavos bigint
)
language sql stable security definer set search_path = public as $$
  select
    m.codigo, m.nome, m.status, m.criado_em,
    (select count(*) from acessos_qr a where a.motorista_id = m.id),
    (select count(*) from acessos_qr a where a.motorista_id = m.id and a.criado_em >= now() - interval '30 days'),
    (select count(*) from usuarios u where u.origem_motorista = m.id),
    (select count(*) from pedidos_contato pc where pc.motorista_id = m.id),
    (select count(*) from destaques d
       left join perfis pf on pf.id = d.perfil_id
       left join usuarios u on u.id = pf.usuario_id
       where d.pagamento = 'pago' and (d.motorista_id = m.id or u.origem_motorista = m.id)),
    (select coalesce(sum(d.valor_centavos), 0) from destaques d
       left join perfis pf on pf.id = d.perfil_id
       left join usuarios u on u.id = pf.usuario_id
       where d.pagamento = 'pago' and (d.motorista_id = m.id or u.origem_motorista = m.id))
  from motoristas m
  order by 5 desc, m.criado_em;
$$;

-- Permissões: só o servidor do site (service_role) acessa.
alter table agenda_itens enable row level security;
alter table buscas_dia enable row level security;
revoke all on vw_perfis from anon, authenticated;
grant all on agenda_itens, buscas_dia, vw_perfis to service_role;
revoke execute on function registrar_busca(text, text, boolean), painel_motoristas() from public, anon, authenticated;
grant execute on function registrar_busca(text, text, boolean), painel_motoristas() to service_role;
