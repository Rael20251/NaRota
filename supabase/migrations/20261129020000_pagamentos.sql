-- NaRota: pagamento Pix dos destaques (Mercado Pago).
-- O destaque só liga depois que o servidor confirma o pagamento com o provedor.
-- A vitrine já usa `fim` para expirar sozinha (perfil: max(fim); vaga: fim > now()).

alter table destaques add column if not exists provedor text not null default 'mercadopago';
alter table destaques add column if not exists provedor_id text;
alter table destaques add column if not exists email text check (char_length(email) <= 120);
alter table destaques add column if not exists pix_copia_cola text;
alter table destaques add column if not exists pix_qr_base64 text;
alter table destaques add column if not exists pix_expira_em timestamptz;
alter table destaques add column if not exists pago_em timestamptz;
alter table destaques add column if not exists atualizado_em timestamptz not null default now();
create unique index if not exists destaques_provedor_id on destaques (provedor, provedor_id) where provedor_id is not null;
create index if not exists destaques_oportunidade on destaques (oportunidade_id) where pagamento = 'pago';

-- Duração de cada produto (dias). Preços ficam no servidor do site.
create or replace function dias_destaque(p_produto text) returns integer
language sql immutable as $$
  select case p_produto when 'perfil_7d' then 7 when 'perfil_30d' then 30 when 'vaga' then 15 end;
$$;

-- Liga o destaque pago. Idempotente: se já estava pago, não muda nada (notificação repetida).
-- Se o anúncio já tinha destaque ativo, o novo começa quando o atual termina.
create or replace function ativar_destaque(p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare d destaques%rowtype; comeco timestamptz;
begin
  select * into d from destaques where id = p_id for update;
  if not found or d.pagamento <> 'pendente' then return false; end if;
  select greatest(now(), coalesce(max(fim), now())) into comeco
  from destaques
  where pagamento = 'pago' and fim > now()
    and ((d.perfil_id is not null and perfil_id = d.perfil_id) or (d.oportunidade_id is not null and oportunidade_id = d.oportunidade_id));
  update destaques
     set pagamento = 'pago', pago_em = now(), inicio = comeco,
         fim = comeco + make_interval(days => dias_destaque(d.produto)), atualizado_em = now()
   where id = p_id;
  return true;
end $$;

revoke execute on function ativar_destaque(uuid) from public, anon, authenticated;
grant execute on function ativar_destaque(uuid), dias_destaque(text) to service_role;
