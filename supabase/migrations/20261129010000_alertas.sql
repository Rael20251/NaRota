-- NaRota: alertas de busca ("me avise quando aparecer").
-- Guarda só o e-mail, os critérios e quando a pessoa consentiu. Cada alerta tem
-- um token para cancelar pelo link do e-mail, sem precisar de conta.

create table if not exists alertas_busca (
  id            uuid primary key default gen_random_uuid(),
  tipo          text not null check (tipo in ('perfil', 'vaga')),
  categoria     text,
  regiao        text,
  dia           text,
  tipo_vaga     text,
  termo         text check (char_length(termo) <= 60),
  email         text not null check (char_length(email) <= 120),
  token         text unique not null,
  consentiu_em  timestamptz not null,
  ativo         boolean not null default true,
  cancelado_em  timestamptz,
  criado_em     timestamptz not null default now()
);
create index if not exists alertas_ativos on alertas_busca (tipo, categoria) where ativo;

-- O mesmo anúncio nunca é avisado duas vezes para o mesmo alerta.
create table if not exists alertas_enviados (
  alerta_id  uuid not null references alertas_busca(id) on delete cascade,
  alvo_id    uuid not null,
  enviado_em timestamptz not null default now(),
  primary key (alerta_id, alvo_id)
);

alter table alertas_busca enable row level security;
alter table alertas_enviados enable row level security;
grant all on alertas_busca, alertas_enviados to service_role;
