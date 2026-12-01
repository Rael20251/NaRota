-- Prova do aceite dos Termos e da Política de Privacidade.
-- Cada aceite guarda: quem (conta ou WhatsApp), onde aceitou (contexto), a versão dos textos, a data e o IP.
-- O IP também serve como registro de acesso (Marco Civil da Internet, art. 15: 6 meses) e é apagado
-- depois de 6 meses (cron diário); o resto fica 5 anos (prazo do Código de Defesa do Consumidor, art. 27).

create table if not exists aceites (
  id            bigint generated always as identity primary key,
  usuario_id    uuid references usuarios(id) on delete set null,
  telefone      text check (telefone ~ '^[0-9]{12,13}$'),
  contexto      text not null check (contexto in ('conta', 'perfil', 'vaga', 'orcamento', 'motorista', 'contato', 'alerta', 'indicacao')),
  versao        text not null check (char_length(versao) <= 20),
  ip            text check (char_length(ip) <= 64),
  criado_em     timestamptz not null default now()
);
create index if not exists aceites_usuario on aceites (usuario_id, criado_em desc);
create index if not exists aceites_telefone on aceites (telefone, criado_em desc);
create index if not exists aceites_data on aceites (criado_em);

alter table usuarios add column if not exists termos_versao text;

alter table aceites enable row level security;
revoke all on aceites from anon, authenticated;
grant all on aceites to service_role;
