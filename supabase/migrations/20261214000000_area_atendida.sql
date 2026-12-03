-- NaRota: publicar e contratar só para quem está no DF e Entorno.
--
-- O site continua aberto para todo mundo (ver, buscar, entrar na conta). A trava fica no servidor
-- (src/lib/area.ts), pela localização do acesso que a Vercel informa (país e estado pelo IP).
-- 1. bloqueios_area: cada tentativa barrada (o que tentou, estado/cidade aproximados, conta se logado).
--    Não guarda IP. Apagadas depois de 90 dias pelo cron diário.
-- 2. usuarios.liberado_fora_area: a equipe libera no /admin quem foi barrado por engano
--    (4G ou VPN mostrando outro estado).
-- Pode rodar mais de uma vez (idempotente).

create table if not exists bloqueios_area (
  id          bigserial primary key,
  acao        text not null check (acao in ('anuncio', 'vaga', 'contato', 'orcamento', 'lembrete')),
  pais        text check (pais ~ '^[A-Z]{2}$'),
  uf          text check (uf ~ '^[A-Z0-9]{1,3}$'),
  cidade      text check (char_length(cidade) <= 80),
  usuario_id  uuid references usuarios(id) on delete set null,
  criado_em   timestamptz not null default now()
);
create index if not exists bloqueios_area_criado on bloqueios_area (criado_em desc);
create index if not exists bloqueios_area_usuario on bloqueios_area (usuario_id) where usuario_id is not null;
alter table bloqueios_area enable row level security;
revoke all on bloqueios_area from anon, authenticated;
grant all on bloqueios_area to service_role;
grant usage on sequence bloqueios_area_id_seq to service_role;

alter table usuarios add column if not exists liberado_fora_area boolean not null default false;

-- 3. sugestoes_cidade: quem é de fora sugere a cidade para a próxima expansão.
--    Contato opcional (só para avisar quando chegar). Apagadas depois de 1 ano pelo cron diário.
create table if not exists sugestoes_cidade (
  id          bigserial primary key,
  cidade      text not null check (char_length(cidade) between 2 and 60),
  uf          text not null check (uf ~ '^[A-Z]{2}$'),
  nome        text check (char_length(nome) <= 60),
  contato     text check (char_length(contato) <= 80),
  recado      text check (char_length(recado) <= 400),
  usuario_id  uuid references usuarios(id) on delete set null,
  criado_em   timestamptz not null default now()
);
create index if not exists sugestoes_cidade_criado on sugestoes_cidade (criado_em desc);
alter table sugestoes_cidade enable row level security;
revoke all on sugestoes_cidade from anon, authenticated;
grant all on sugestoes_cidade to service_role;
grant usage on sequence sugestoes_cidade_id_seq to service_role;
