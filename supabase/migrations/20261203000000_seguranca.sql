-- NaRota: reforço de segurança do banco (29/11/2026).
-- O site só fala com o banco pelo servidor (service_role). A chave pública (anon) serve só para o login.
-- Aqui tiramos qualquer permissão que tenha sobrado para anon/authenticated nas tabelas, sequências e funções,
-- e impedimos que objetos novos nasçam com essas permissões. Também criamos a checagem de bloqueio do /admin.

-- Bloqueio do /admin: só consulta (não registra) se a chave passou do limite de senhas erradas.
create or replace function admin_bloqueado(p_chave text, p_maximo integer, p_janela_min integer) returns boolean
language sql stable security definer set search_path = public as $$
  select count(*) >= p_maximo from tentativas
  where chave = p_chave and criado_em > now() - make_interval(mins => p_janela_min);
$$;

-- Nada de tabela, sequência ou função acessível pela chave pública.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

-- Objetos criados daqui para frente também nascem fechados.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- O servidor do site continua com acesso a tudo.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
