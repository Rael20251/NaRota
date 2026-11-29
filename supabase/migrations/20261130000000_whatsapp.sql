-- NaRota: mensagens automáticas pelo WhatsApp.
-- 1) Confirmação do telefone por código (selo "Telefone confirmado").
-- 2) "Fechou?" automático para as duas partes de um contato.

-- Telefones confirmados por código -------------------------------------------------
-- Fica separado de `usuarios` porque a pessoa confirma o número antes de o cadastro existir.
create table if not exists telefones_confirmados (
  telefone      text primary key check (telefone ~ '^[0-9]{12,13}$'),
  confirmado_em timestamptz not null default now()
);

-- Códigos enviados (só o resumo do código fica guardado).
create table if not exists codigos_telefone (
  id          bigserial primary key,
  telefone    text not null check (telefone ~ '^[0-9]{12,13}$'),
  codigo_hash text not null,
  expira_em   timestamptz not null,
  tentativas  smallint not null default 0,
  usado_em    timestamptz,
  criado_em   timestamptz not null default now()
);
create index if not exists codigos_telefone_tel on codigos_telefone (telefone, criado_em desc);

-- Registro das mensagens enviadas (para conferir falhas e não repetir envio).
create table if not exists mensagens_whatsapp (
  id         bigserial primary key,
  telefone   text not null,
  modelo     text not null,
  referencia text,
  wamid      text,
  erro       text,
  criado_em  timestamptz not null default now()
);
create index if not exists mensagens_whatsapp_ref on mensagens_whatsapp (referencia);

-- Selo: perfil de telefone confirmado sobe para o nível 1 -----------------------------
create or replace function aplicar_selo_telefone() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.nivel_verificacao < 1 and exists (
    select 1 from usuarios u join telefones_confirmados t on t.telefone = u.telefone where u.id = new.usuario_id
  ) then
    new.nivel_verificacao := 1;
  end if;
  return new;
end $$;

drop trigger if exists selo_telefone on perfis;
create trigger selo_telefone before insert or update of usuario_id on perfis
  for each row execute function aplicar_selo_telefone();

-- Confirma o número: guarda e dá o selo aos perfis que já existem com ele.
create or replace function confirmar_telefone(p_telefone text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into telefones_confirmados (telefone) values (p_telefone)
    on conflict (telefone) do update set confirmado_em = now();
  update perfis set nivel_verificacao = 1
   where nivel_verificacao < 1 and usuario_id in (select id from usuarios where telefone = p_telefone);
end $$;

-- "Fechou?" automático ------------------------------------------------------------------
-- Dono = quem publicou (profissional no perfil, contratante na vaga).
-- Quem clicou só recebe mensagem se deixou o número e aceitou.
alter table pedidos_contato add column if not exists token_dono text not null default replace(gen_random_uuid()::text, '-', '');
alter table pedidos_contato add column if not exists token_clicou text not null default replace(gen_random_uuid()::text, '-', '');
alter table pedidos_contato add column if not exists telefone_clicou text check (telefone_clicou ~ '^[0-9]{12,13}$');
alter table pedidos_contato add column if not exists avisado_dono_em timestamptz;
alter table pedidos_contato add column if not exists avisado_clicou_em timestamptz;
create unique index if not exists pedidos_token_dono on pedidos_contato (token_dono);
create unique index if not exists pedidos_token_clicou on pedidos_contato (token_clicou);
create index if not exists pedidos_perguntar on pedidos_contato (perguntar_em) where avisado_dono_em is null or avisado_clicou_em is null;

alter table telefones_confirmados enable row level security;
alter table codigos_telefone enable row level security;
alter table mensagens_whatsapp enable row level security;
grant all on telefones_confirmados, codigos_telefone, mensagens_whatsapp to service_role;
grant all on sequence codigos_telefone_id_seq, mensagens_whatsapp_id_seq to service_role;
revoke execute on function confirmar_telefone(text) from public, anon, authenticated;
grant execute on function confirmar_telefone(text) to service_role;
