-- NaRota: contas com login, perfis de contratante e motorista parceiro, limite do plano grátis.

-- Usuários ---------------------------------------------------------------------
-- Com login, a conta nasce pelo e-mail ou Google e o WhatsApp vem depois.
alter table usuarios alter column telefone drop not null;
alter table usuarios drop constraint if exists usuarios_telefone_key;
alter table usuarios add column if not exists email text;
alter table usuarios add column if not exists regiao_id smallint references regioes(id);
-- Perfil de contratante: o nome que aparece nas vagas (pessoa ou empresa).
alter table usuarios add column if not exists contratante_nome text check (char_length(contratante_nome) <= 80);
alter table usuarios add column if not exists contratante_tipo text check (contratante_tipo in ('pessoa', 'empresa'));
alter table usuarios add column if not exists plano text not null default 'gratis' check (plano in ('gratis', 'pro'));

-- Um número de WhatsApp por conta com login. Cadastros antigos sem login ficam de fora.
create unique index if not exists usuarios_telefone_conta on usuarios (telefone) where auth_id is not null;
create index if not exists usuarios_telefone on usuarios (telefone);

-- Motorista parceiro ------------------------------------------------------------
-- A pessoa pede pela conta; o Rael aprova no /admin e o código passa a valer.
alter table motoristas add column if not exists usuario_id uuid unique references usuarios(id) on delete set null;
alter table motoristas add column if not exists status text not null default 'ativo' check (status in ('pendente', 'ativo', 'recusado'));
alter table motoristas add column if not exists aplicativo text check (char_length(aplicativo) <= 40);
alter table motoristas add column if not exists carro text check (char_length(carro) <= 60);
alter table motoristas add column if not exists regiao_id smallint references regioes(id);

-- Plano grátis: 1 anúncio de perfil e 1 vaga ativa por conta ---------------------
create function limite_plano(p_usuario uuid, p_tipo text) returns integer
language sql stable set search_path = public as $$
  select case when (select plano from usuarios where id = p_usuario) = 'pro' then 10 else 1 end;
$$;

create function conferir_limite_perfil() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.status <> 'oculto' and (
    select count(*) from perfis
    where usuario_id = new.usuario_id and status <> 'oculto' and id <> new.id
  ) >= limite_plano(new.usuario_id, 'perfil') then
    raise exception 'limite_plano: o plano grátis permite 1 anúncio ativo' using errcode = 'P0001';
  end if;
  return new;
end $$;

create function conferir_limite_vaga() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.status in ('em_revisao', 'aberta') and (
    select count(*) from oportunidades
    where contratante_id = new.contratante_id and status in ('em_revisao', 'aberta') and id <> new.id
  ) >= limite_plano(new.contratante_id, 'vaga') then
    raise exception 'limite_plano: o plano grátis permite 1 vaga aberta por vez' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger limite_perfil before insert or update of status, usuario_id on perfis
  for each row execute function conferir_limite_perfil();
create trigger limite_vaga before insert or update of status, contratante_id on oportunidades
  for each row execute function conferir_limite_vaga();

-- Anti-spam: tentativas por chave (conta, IP resumido) numa janela de tempo -------
create table if not exists tentativas (
  id         bigserial primary key,
  chave      text not null,
  criado_em  timestamptz not null default now()
);
create index if not exists tentativas_chave on tentativas (chave, criado_em);
alter table tentativas enable row level security;

-- Registra a tentativa e diz se ainda está dentro do limite.
create function permitir_tentativa(p_chave text, p_maximo integer, p_janela_min integer) returns boolean
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  delete from tentativas where criado_em < now() - interval '1 day';
  select count(*) into n from tentativas where chave = p_chave and criado_em > now() - make_interval(mins => p_janela_min);
  if n >= p_maximo then return false; end if;
  insert into tentativas (chave) values (p_chave);
  return true;
end $$;

revoke execute on function permitir_tentativa(text, integer, integer), limite_plano(uuid, text) from public, anon, authenticated;
grant all on tentativas to service_role;
grant all on sequence tentativas_id_seq to service_role;
grant execute on function permitir_tentativa(text, integer, integer), limite_plano(uuid, text) to service_role;

-- O QR só conta para motoristas aprovados.
create or replace function registrar_acesso_qr(p_codigo text) returns void
language sql security definer set search_path = public as $$
  insert into acessos_qr (motorista_id)
  select id from motoristas where codigo = upper(p_codigo) and ativo and status = 'ativo';
$$;
