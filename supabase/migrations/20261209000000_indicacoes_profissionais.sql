-- "Indicar um profissional": quem usa o site (passageiro, cliente) indica um profissional de confiança.
-- A equipe recebe a indicação no /admin e convida o profissional pelo WhatsApp.
-- O WhatsApp do profissional só serve para esse convite: a indicação que não vira anúncio é apagada
-- 60 dias depois (limparIndicacoesAntigas no cron diário).
-- Quando o profissional indicado tem anúncio publicado, a indicação é ligada ao perfil (perfil_id) e
-- aparece nele como "Indicado por N clientes"; o primeiro nome e o motivo só aparecem se quem indicou deixou (publicar).

create table if not exists indicacoes_profissionais (
  id              uuid primary key default gen_random_uuid(),
  nome            text not null check (char_length(nome) between 2 and 60),
  telefone        text not null check (telefone ~ '^[0-9]{12,13}$'),
  categoria_id    smallint not null references categorias(id),
  regiao_id       smallint references regioes(id),
  motivo          text check (char_length(motivo) <= 300),
  quem_indicou    text not null check (char_length(quem_indicou) between 2 and 60),
  usuario_id      uuid references usuarios(id) on delete set null,
  motorista_id    uuid references motoristas(id) on delete set null,
  perfil_id       uuid references perfis(id) on delete cascade,
  publicar        boolean not null default false,
  convidado_em    timestamptz,
  criado_em       timestamptz not null default now()
);
create index if not exists indicacoes_profissionais_abertas on indicacoes_profissionais (criado_em desc) where convidado_em is null and perfil_id is null;
-- Cada pessoa indica o mesmo profissional uma vez só.
create unique index if not exists indicacoes_profissionais_unica on indicacoes_profissionais (telefone, lower(quem_indicou));
create index if not exists indicacoes_profissionais_perfil on indicacoes_profissionais (perfil_id) where perfil_id is not null;
create index if not exists indicacoes_profissionais_telefone on indicacoes_profissionais (telefone);

alter table indicacoes_profissionais enable row level security;
revoke all on indicacoes_profissionais from anon, authenticated;
grant all on indicacoes_profissionais to service_role;
