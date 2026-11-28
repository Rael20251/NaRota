-- Só para testes fora do Supabase: cria os papéis e o esquema auth que o Supabase já traz.
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as 'select null::uuid';
