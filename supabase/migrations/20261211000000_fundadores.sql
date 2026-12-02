-- "Fundadores do bairro": os 10 primeiros anúncios aprovados de cada profissão em cada cidade ganham o selo
-- "Fundador" (para sempre) e 30 dias de destaque grátis (produto 'fundador', valor 0, não conta como venda).

alter table perfis add column if not exists fundador_em timestamptz;
create index if not exists perfis_fundador on perfis (categoria_id) where fundador_em is not null;

alter table destaques drop constraint if exists destaques_produto_check;
alter table destaques add constraint destaques_produto_check check (produto in ('perfil_7d', 'perfil_30d', 'vaga', 'fundador'));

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
  pf.turnos,
  pf.fundador_em
from perfis pf
join usuarios u on u.id = pf.usuario_id and u.ativo
join categorias c on c.id = pf.categoria_id;

revoke all on vw_perfis from anon, authenticated;
grant all on vw_perfis to service_role;
