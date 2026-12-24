-- NaRota (24/12/2026): editar o anúncio sem tirá-lo do ar.
-- A mudança de texto de um anúncio publicado espera aqui até a equipe aprovar; a versão aprovada continua na busca.
-- Preço, dias e turnos não passam por aqui: o site muda na hora.
-- Pode ser aplicada antes ou depois do site novo: sem a tabela, editar volta a tirar o anúncio do ar, como antes.

create table if not exists edicoes_perfil (
  perfil_id     uuid primary key references perfis(id) on delete cascade,
  -- Muda a cada envio: a equipe só aprova exatamente o texto que leu.
  versao        uuid not null default gen_random_uuid(),
  categoria_id  smallint not null references categorias(id),
  tipo          text not null check (tipo in ('servicos', 'trabalho')),
  titulo        text not null check (char_length(titulo) <= 120),
  descricao     text not null check (char_length(descricao) <= 1500),
  servicos      text[] not null default '{}',
  unidade_preco text not null,
  regioes       smallint[] not null check (cardinality(regioes) > 0),
  criado_em     timestamptz not null default now()
);

alter table edicoes_perfil enable row level security;
revoke all on edicoes_perfil from anon, authenticated;
grant all on edicoes_perfil to service_role;

-- Põe a edição aprovada no ar, tudo de uma vez. Devolve false se a edição mudou depois de lida ou se o anúncio saiu do ar.
create or replace function aplicar_edicao_perfil(p_perfil uuid, p_versao uuid) returns boolean
language plpgsql set search_path = public as $$
declare e edicoes_perfil;
begin
  select * into e from edicoes_perfil where perfil_id = p_perfil and versao = p_versao for update;
  if not found then return false; end if;
  update perfis set
    categoria_id = e.categoria_id, tipo = e.tipo, titulo = e.titulo, descricao = e.descricao,
    servicos = e.servicos, unidade_preco = e.unidade_preco, atualizado_em = now()
   where id = p_perfil and status = 'publicado';
  if not found then return false; end if;
  delete from perfil_regioes where perfil_id = p_perfil;
  insert into perfil_regioes (perfil_id, regiao_id) select p_perfil, r from (select distinct unnest(e.regioes) as r) x;
  delete from edicoes_perfil where perfil_id = p_perfil;
  return true;
end $$;

revoke execute on function aplicar_edicao_perfil(uuid, uuid) from public, anon, authenticated;
grant execute on function aplicar_edicao_perfil(uuid, uuid) to service_role;
