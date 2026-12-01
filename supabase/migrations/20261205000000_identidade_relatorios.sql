-- NaRota: verificação nível 2 (documento + selfie) com envio real, e "Chamar de novo".
-- As imagens ficam num bucket PRIVADO ("documentos"). Só o servidor do site (service_role) lê,
-- o admin vê por link assinado de poucos minutos, e as imagens são apagadas depois da decisão:
-- no banco fica só "aprovada" ou "recusada" (LGPD: guardar o mínimo).

create table if not exists verificacoes_identidade (
  id              uuid primary key default gen_random_uuid(),
  usuario_id      uuid not null references usuarios(id) on delete cascade,
  doc_caminho     text check (char_length(doc_caminho) <= 200),     -- null depois da decisão
  selfie_caminho  text check (char_length(selfie_caminho) <= 200),  -- null depois da decisão
  status          text not null default 'pendente' check (status in ('pendente', 'aprovada', 'recusada')),
  motivo          text check (char_length(motivo) <= 300),
  criado_em       timestamptz not null default now(),
  decidido_em     timestamptz
);
create index if not exists verificacoes_identidade_usuario on verificacoes_identidade (usuario_id, criado_em desc);
-- Um pedido em análise por pessoa.
create unique index if not exists verificacoes_identidade_uma_pendente
  on verificacoes_identidade (usuario_id) where status = 'pendente';

-- Bucket privado (só existe no Supabase, não no teste local).
do $$ begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('documentos', 'documentos', false, 2097152, array['image/jpeg', 'image/webp'])
    on conflict (id) do update set public = false;
  end if;
end $$;

-- Selo: anúncio novo de quem já teve a identidade conferida já nasce com o nível 2.
create or replace function aplicar_selo_identidade() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.nivel_verificacao < 2 and exists (
    select 1 from verificacoes_identidade v where v.usuario_id = new.usuario_id and v.status = 'aprovada'
  ) then
    new.nivel_verificacao := 2;
  end if;
  return new;
end $$;

drop trigger if exists selo_identidade on perfis;
create trigger selo_identidade before insert or update of usuario_id on perfis
  for each row execute function aplicar_selo_identidade();

-- Decisão do admin: grava, dá (ou não) o selo e devolve os caminhos das imagens para o site apagar.
create or replace function decidir_verificacao(p_id uuid, p_aprovar boolean, p_motivo text)
returns table (usuario_id uuid, doc_caminho text, selfie_caminho text)
language plpgsql security definer set search_path = public as $$
declare v verificacoes_identidade;
begin
  select * into v from verificacoes_identidade where id = p_id and status = 'pendente' for update;
  if not found then return; end if;
  update verificacoes_identidade
     set status = case when p_aprovar then 'aprovada' else 'recusada' end,
         motivo = case when p_aprovar then null else left(p_motivo, 300) end,
         decidido_em = now(), doc_caminho = null, selfie_caminho = null
   where id = p_id;
  if p_aprovar then
    update perfis set nivel_verificacao = 2 where perfis.usuario_id = v.usuario_id and nivel_verificacao < 2;
  end if;
  return query select v.usuario_id, v.doc_caminho, v.selfie_caminho;
end $$;

-- Permissões: só o servidor do site (service_role) acessa.
alter table verificacoes_identidade enable row level security;
revoke all on verificacoes_identidade from anon, authenticated;
grant all on verificacoes_identidade to service_role;
revoke execute on function aplicar_selo_identidade(), decidir_verificacao(uuid, boolean, text) from public, anon, authenticated;
grant execute on function aplicar_selo_identidade(), decidir_verificacao(uuid, boolean, text) to service_role;
