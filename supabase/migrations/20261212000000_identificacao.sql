-- NaRota: o profissional pode se identificar pelo MEI (CNPJ) ou pelo CPF, se quiser.
-- CNPJ do MEI é dado público (Receita Federal) e aparece no perfil.
-- CPF é dado pessoal: fica só aqui, nunca aparece no site; a equipe usa para conferir
-- com o documento da verificação nível 2. Tabela privada: só o servidor (service_role) acessa.
-- Apagar a conta apaga a identificação junto (on delete cascade).

create table if not exists identificacoes (
  usuario_id     uuid primary key references usuarios(id) on delete cascade,
  tipo           text not null check (tipo in ('mei', 'cpf')),
  cnpj           text check (cnpj ~ '^[0-9]{14}$'),
  cpf            text check (cpf ~ '^[0-9]{11}$'),
  -- Resultado da consulta pública do CNPJ (null = não deu para consultar).
  cnpj_ativo     boolean,
  cnpj_mei       boolean,
  razao_social   text check (char_length(razao_social) <= 200),
  conferido_em   timestamptz,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  check ((tipo = 'mei' and cnpj is not null and cpf is null) or (tipo = 'cpf' and cpf is not null and cnpj is null))
);
-- Um mesmo documento não pode estar em duas contas.
create unique index if not exists identificacoes_cnpj on identificacoes (cnpj) where cnpj is not null;
create unique index if not exists identificacoes_cpf on identificacoes (cpf) where cpf is not null;

alter table identificacoes enable row level security;
revoke all on identificacoes from anon, authenticated;
grant all on identificacoes to service_role;
