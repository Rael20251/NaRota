-- NaRota: correções da auditoria de segurança (método Cloudflare, 30/11/2026).
-- 1. Selo "Telefone confirmado" acompanha o número da conta: se o telefone mudar para um número
--    não confirmado, o selo cai; se mudar para um número já confirmado, o selo volta.
-- 2. Números públicos do perfil ("vizinhos contrataram" e "compareceu X de Y") só contam contatos
--    em que o profissional também respondeu "fechou" pelo link dele. Antes, quem clicou (sem login)
--    podia mudar esses números sozinho.

-- 1. Selo do telefone ---------------------------------------------------------------------
create or replace function atualizar_selo_telefone() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.telefone is distinct from old.telefone then
    if new.telefone is not null and exists (select 1 from telefones_confirmados t where t.telefone = new.telefone) then
      update perfis set nivel_verificacao = 1 where usuario_id = new.id and nivel_verificacao < 1;
    else
      update perfis set nivel_verificacao = 0 where usuario_id = new.id and nivel_verificacao = 1;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists selo_telefone_usuario on usuarios;
create trigger selo_telefone_usuario after update of telefone on usuarios
  for each row execute function atualizar_selo_telefone();

revoke execute on function atualizar_selo_telefone() from public, anon, authenticated;
grant execute on function atualizar_selo_telefone() to service_role;

-- 2. Visão do perfil: igual à anterior, contando só contatos confirmados pelos dois lados ---
create or replace view vw_perfis with (security_invoker = on) as
select
  pf.id,
  pf.status,
  pf.tipo,
  u.nome_publico                                   as nome,
  u.telefone                                       as whatsapp,
  c.slug                                           as categoria,
  pf.titulo,
  pf.descricao,
  pf.servicos,
  coalesce((select array_agg(r.slug order by r.id)
            from perfil_regioes pr join regioes r on r.id = pr.regiao_id
            where pr.perfil_id = pf.id), '{}')     as regioes,
  pf.dias,
  pf.preco_min_centavos,
  pf.preco_max_centavos,
  pf.unidade_preco,
  pf.nivel_verificacao,
  (select max(d.fim) from destaques d
    where d.perfil_id = pf.id and d.pagamento = 'pago')            as destaque_ate,
  (select count(*) from pedidos_contato pc
    where pc.perfil_id = pf.id and pc.estado_contratante = 'fechou'
      and pc.estado_profissional = 'fechou')                           as contratado_por_vizinhos,
  (select round(avg(a.nota)::numeric, 2) from vw_avaliacoes_publicas a
    where a.perfil_id = pf.id and a.papel = 'profissional')        as nota_media,
  (select count(*) from vw_avaliacoes_publicas a
    where a.perfil_id = pf.id and a.papel = 'profissional')        as num_avaliacoes,
  pf.criado_em,
  pf.pausado,
  coalesce((select array_agg(f.caminho order by f.criado_em)
            from perfil_fotos f where f.perfil_id = pf.id and f.status = 'aprovada'), '{}') as fotos,
  (select count(*) from pedidos_contato pc
    where pc.compareceu is true
      and ((pc.perfil_id = pf.id and pc.estado_profissional = 'fechou')
           or (pc.oportunidade_id is not null and pc.usuario_id = pf.usuario_id))) as compareceu_vezes,
  (select count(*) from pedidos_contato pc
    where pc.compareceu is not null
      and ((pc.perfil_id = pf.id and pc.estado_profissional = 'fechou')
           or (pc.oportunidade_id is not null and pc.usuario_id = pf.usuario_id))) as comparecimento_total,
  (select count(*) from vw_avaliacoes_publicas a
    where a.perfil_id = pf.id and a.papel = 'profissional' and 'Respondeu rápido' = any(a.criterios)) as responde_rapido,
  pf.usuario_id,
  pf.turnos
from perfis pf
join usuarios u on u.id = pf.usuario_id and u.ativo
join categorias c on c.id = pf.categoria_id;

revoke all on vw_perfis from anon, authenticated;
grant all on vw_perfis to service_role;
