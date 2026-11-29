-- NaRota: ideias vindas da comparação com GetNinjas, Triider e Parafuzo (29/11/2026).
-- Fotos dos trabalhos, pausar anúncio, visitas ao perfil, histórico de quem chamou,
-- confirmação da véspera e comparecimento, pedido de orçamento para vários,
-- convite de colegas e avisos (e-mail e WhatsApp).

-- Fotos dos trabalhos -------------------------------------------------------------
-- Cada foto passa pela moderação do /admin antes de aparecer no perfil.
create table if not exists perfil_fotos (
  id         uuid primary key default gen_random_uuid(),
  perfil_id  uuid not null references perfis(id) on delete cascade,
  caminho    text not null check (char_length(caminho) <= 200),   -- caminho no bucket "fotos"
  status     text not null default 'pendente' check (status in ('pendente', 'aprovada', 'recusada')),
  criado_em  timestamptz not null default now()
);
create index if not exists perfil_fotos_perfil on perfil_fotos (perfil_id, criado_em);

-- Bucket público de fotos no Supabase Storage (só existe no Supabase, não no teste local).
do $$ begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('fotos', 'fotos', true, 1048576, array['image/jpeg', 'image/webp'])
    on conflict (id) do nothing;
  end if;
end $$;

-- Pausar o anúncio (férias, agenda cheia) sem apagar --------------------------------
alter table perfis add column if not exists pausado boolean not null default false;

-- Visitas ao perfil por dia (para "Meu desempenho") ----------------------------------
create table if not exists perfil_visitas (
  perfil_id  uuid not null references perfis(id) on delete cascade,
  dia        date not null default (now() at time zone 'America/Sao_Paulo')::date,
  visitas    integer not null default 0,
  primary key (perfil_id, dia)
);

create or replace function registrar_visita_perfil(p_perfil uuid) returns void
language sql security definer set search_path = public as $$
  insert into perfil_visitas (perfil_id, dia, visitas)
  select p_perfil, (now() at time zone 'America/Sao_Paulo')::date, 1
  where exists (select 1 from perfis where id = p_perfil and status = 'publicado')
  on conflict (perfil_id, dia) do update set visitas = perfil_visitas.visitas + 1;
$$;

-- Contatos: quem clicou (se estava logado), dia do serviço, véspera e comparecimento ---
alter table pedidos_contato add column if not exists usuario_id uuid references usuarios(id) on delete set null;
alter table pedidos_contato add column if not exists data_servico date;
alter table pedidos_contato add column if not exists presenca text check (presenca in ('vou', 'nao_vou'));
alter table pedidos_contato add column if not exists compareceu boolean;
create index if not exists pedidos_usuario on pedidos_contato (usuario_id) where usuario_id is not null;
create index if not exists pedidos_data_servico on pedidos_contato (data_servico) where data_servico is not null;

-- Contas: avisos, convite de colegas ---------------------------------------------------
alter table usuarios add column if not exists avisos boolean not null default true;
alter table usuarios add column if not exists codigo_convite text unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
alter table usuarios add column if not exists indicado_por uuid references usuarios(id) on delete set null;
update usuarios set codigo_convite = substr(replace(gen_random_uuid()::text, '-', ''), 1, 8) where codigo_convite is null;

-- Pedido de orçamento para vários profissionais (grátis para os dois lados) ------------
create table if not exists pedidos_orcamento (
  id            uuid primary key default gen_random_uuid(),
  usuario_id    uuid references usuarios(id) on delete set null,
  nome          text not null check (char_length(nome) between 2 and 60),
  telefone      text not null check (telefone ~ '^[0-9]{12,13}$'),
  categoria_id  smallint not null references categorias(id),
  regiao_id     smallint not null references regioes(id),
  descricao     text not null check (char_length(descricao) between 10 and 800),
  quando        text check (char_length(quando) <= 80),
  consentiu_em  timestamptz not null,
  criado_em     timestamptz not null default now()
);
create table if not exists orcamento_envios (
  orcamento_id  uuid not null references pedidos_orcamento(id) on delete cascade,
  perfil_id     uuid not null references perfis(id) on delete cascade,
  pedido_id     uuid references pedidos_contato(id) on delete set null,
  criado_em     timestamptz not null default now(),
  primary key (orcamento_id, perfil_id)
);
create index if not exists orcamento_envios_perfil on orcamento_envios (perfil_id, criado_em desc);

-- Avisos já enviados (cada aviso sai uma vez só) --------------------------------------
create table if not exists avisos_enviados (
  chave      text primary key,
  enviado_em timestamptz not null default now()
);

-- Visão do perfil: mesmas colunas de antes, mais as novas no fim --------------------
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
  pf.usuario_id
from perfis pf
join usuarios u on u.id = pf.usuario_id and u.ativo
join categorias c on c.id = pf.categoria_id;

-- Permissões: só o servidor do site (service_role) acessa.
alter table perfil_fotos enable row level security;
alter table perfil_visitas enable row level security;
alter table pedidos_orcamento enable row level security;
alter table orcamento_envios enable row level security;
alter table avisos_enviados enable row level security;
revoke all on vw_perfis from anon, authenticated;
grant all on perfil_fotos, perfil_visitas, pedidos_orcamento, orcamento_envios, avisos_enviados, vw_perfis to service_role;
revoke execute on function registrar_visita_perfil(uuid) from public, anon, authenticated;
grant execute on function registrar_visita_perfil(uuid) to service_role;
