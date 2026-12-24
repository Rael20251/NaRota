-- NaRota (24/12/2026): recusar com motivo ("pedir ajuste") e bloquear conta pelo /admin.
-- Só cria tabelas novas. O site funciona sem elas: recusar segue sem motivo e o botão de bloquear avisa que falta esta migração.

-- O último recado da equipe sobre um anúncio ou vaga recusado. Some quando a pessoa corrige ou a equipe aprova.
create table if not exists recados_moderacao (
  id              bigint generated always as identity primary key,
  perfil_id       uuid unique references perfis(id) on delete cascade,
  oportunidade_id uuid unique references oportunidades(id) on delete cascade,
  motivo          text not null check (char_length(motivo) between 3 and 300),
  -- true: "pedir ajuste", a pessoa pode corrigir e mandar de novo. false: recusado de vez.
  pode_corrigir   boolean not null default true,
  criado_em       timestamptz not null default now(),
  check (num_nonnulls(perfil_id, oportunidade_id) = 1)
);

-- Contas bloqueadas pela equipe (usuarios.ativo = false), com o motivo e quando.
create table if not exists contas_bloqueadas (
  usuario_id uuid primary key references usuarios(id) on delete cascade,
  motivo     text not null check (char_length(motivo) between 3 and 300),
  criado_em  timestamptz not null default now()
);

alter table recados_moderacao enable row level security;
alter table contas_bloqueadas enable row level security;
revoke all on recados_moderacao, contas_bloqueadas from anon, authenticated;
grant all on recados_moderacao, contas_bloqueadas to service_role;

-- Bloqueia de uma vez: a conta não publica mais nada e o que estava no ar (ou na fila) some.
create or replace function bloquear_conta(p_usuario uuid, p_motivo text) returns boolean
language plpgsql set search_path = public as $$
begin
  update usuarios set ativo = false where id = p_usuario;
  if not found then return false; end if;
  insert into contas_bloqueadas (usuario_id, motivo) values (p_usuario, p_motivo)
    on conflict (usuario_id) do update set motivo = excluded.motivo, criado_em = now();
  delete from edicoes_perfil where perfil_id in (select id from perfis where usuario_id = p_usuario);
  update perfis set status = 'oculto' where usuario_id = p_usuario and status <> 'oculto';
  update oportunidades set status = 'oculta' where contratante_id = p_usuario and status in ('em_revisao', 'aberta');
  update motoristas set ativo = false where usuario_id = p_usuario;
  return true;
end $$;

-- Desbloqueia só a conta. Os anúncios voltam para a fila, para a equipe olhar antes de aparecerem de novo.
create or replace function desbloquear_conta(p_usuario uuid) returns boolean
language plpgsql set search_path = public as $$
begin
  delete from contas_bloqueadas where usuario_id = p_usuario;
  if not found then return false; end if;
  update usuarios set ativo = true where id = p_usuario;
  -- Só o que cabe no plano (os mais novos): voltar tudo esbarraria no limite de anúncios ativos.
  update perfis set status = 'em_revisao' where id in (
    select id from perfis where usuario_id = p_usuario and status = 'oculto' order by criado_em desc limit limite_plano(p_usuario, 'perfil')
  );
  update motoristas set ativo = true where usuario_id = p_usuario and status = 'ativo';
  return true;
end $$;

revoke execute on function bloquear_conta(uuid, text), desbloquear_conta(uuid) from public, anon, authenticated;
grant execute on function bloquear_conta(uuid, text), desbloquear_conta(uuid) to service_role;
