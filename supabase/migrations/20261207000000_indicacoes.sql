-- Indicações: o motorista (ou quem cria o QR) vê quantas pessoas abriram o QR e quantas criaram conta.
--
-- 1. Cada leitura do QR guarda se é uma pessoa nova (o navegador ainda não tinha vindo por esse QR).
--    Não guardamos IP, aparelho nem nada que identifique o passageiro.
-- 2. Leituras repetidas do mesmo lugar em pouco tempo (até 6 por hora por QR) não inflam o número.
--    A chave do limite é um resumo (hash) do IP feito no servidor do site; o IP nunca chega ao banco.
-- 3. indicacoes_motorista() devolve os números por dia (fuso de Brasília) para a página /indicacoes.
--    A conta do próprio motorista não conta como indicação dele.

alter table acessos_qr add column if not exists novo boolean not null default true;

create or replace function registrar_acesso_qr(p_codigo text, p_novo boolean, p_chave text)
returns void
language plpgsql security definer set search_path = public as $$
declare m uuid;
begin
  select id into m from motoristas where codigo = upper(p_codigo) and ativo and status = 'ativo';
  if m is null then return; end if;
  if p_chave is not null and not permitir_tentativa(left('qr:' || upper(p_codigo) || ':' || p_chave, 120), 6, 60) then return; end if;
  insert into acessos_qr (motorista_id, novo) values (m, coalesce(p_novo, true));
end $$;

create or replace function indicacoes_motorista(p_codigo text)
returns table (dia date, leituras bigint, pessoas bigint, contas bigint, anuncios bigint, contatos bigint)
language sql stable security definer set search_path = public as $$
  with m as (select id, usuario_id from motoristas where codigo = upper(p_codigo)),
  a as (
    select (a.criado_em at time zone 'America/Sao_Paulo')::date d, count(*) leituras, count(*) filter (where a.novo) pessoas
    from acessos_qr a join m on a.motorista_id = m.id group by 1
  ),
  u as (
    select (u.criado_em at time zone 'America/Sao_Paulo')::date d, count(*) contas
    from usuarios u join m on u.origem_motorista = m.id
    where u.id is distinct from m.usuario_id group by 1
  ),
  p as (
    select (p.criado_em at time zone 'America/Sao_Paulo')::date d, count(*) anuncios
    from perfis p join usuarios u on u.id = p.usuario_id join m on u.origem_motorista = m.id
    where u.id is distinct from m.usuario_id group by 1
  ),
  c as (
    select (c.criado_em at time zone 'America/Sao_Paulo')::date d, count(*) contatos
    from pedidos_contato c join m on c.motorista_id = m.id group by 1
  ),
  dias as (select d from a union select d from u union select d from p union select d from c)
  select dias.d, coalesce(a.leituras, 0), coalesce(a.pessoas, 0), coalesce(u.contas, 0), coalesce(p.anuncios, 0), coalesce(c.contatos, 0)
  from dias
  left join a on a.d = dias.d
  left join u on u.d = dias.d
  left join p on p.d = dias.d
  left join c on c.d = dias.d
  order by dias.d;
$$;

-- Direito de apagar a conta (LGPD): um motorista com indicações não conseguia apagar a conta, porque as
-- contas, contatos e destaques que vieram pelo QR dele apontavam para o cadastro de motorista sem regra de exclusão.
-- Agora, ao apagar o motorista, essas linhas só perdem a referência (os números do motorista somem junto).
do $$
declare r record;
begin
  for r in
    select c.conname, c.conrelid::regclass as tabela, a.attname as coluna
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
    where c.contype = 'f' and c.confrelid = 'public.motoristas'::regclass
      and c.conrelid in ('public.usuarios'::regclass, 'public.pedidos_contato'::regclass, 'public.destaques'::regclass)
      and c.confdeltype <> 'n'
  loop
    execute format('alter table %s drop constraint %I', r.tabela, r.conname);
    execute format('alter table %s add constraint %I foreign key (%I) references motoristas(id) on delete set null', r.tabela, r.conname, r.coluna);
  end loop;
end $$;

-- Só o servidor do site (service_role) chama estas funções.
revoke execute on function registrar_acesso_qr(text, boolean, text), indicacoes_motorista(text) from public, anon, authenticated;
grant execute on function registrar_acesso_qr(text, boolean, text), indicacoes_motorista(text) to service_role;
