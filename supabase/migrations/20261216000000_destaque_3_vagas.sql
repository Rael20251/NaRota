-- Destaque com no máximo 3 vagas por profissão e região, e prêmio novo dos Fundadores (selo + 3 meses de Pro).
-- Só acrescenta colunas e funções: pode ser aplicada antes de publicar o site novo.

-- 1. Regiões e profissão que cada destaque comprou. Vazio (null) = todas as do anúncio (destaques vendidos ou dados antes desta regra).
alter table destaques add column if not exists regioes smallint[];
alter table destaques add column if not exists categoria_id smallint references categorias(id);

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
  pf.fundador_em,
  -- Regiões onde este anúncio está no topo agora (compras antigas, sem região marcada, valem em todas).
  coalesce((select array_agg(distinct r.slug)
            from destaques d
            join perfil_regioes pr on pr.perfil_id = pf.id
            join regioes r on r.id = pr.regiao_id
            where d.perfil_id = pf.id and d.pagamento = 'pago'
              and coalesce(d.inicio, now()) <= now() and d.fim > now()
              and (d.regioes is null or pr.regiao_id = any(d.regioes))
              and (d.categoria_id is null or d.categoria_id = pf.categoria_id)), '{}') as destaque_regioes
from perfis pf
join usuarios u on u.id = pf.usuario_id and u.ativo
join categorias c on c.id = pf.categoria_id;

revoke all on vw_perfis from anon, authenticated;
grant all on vw_perfis to service_role;

-- 2. Quem ocupa as vagas do destaque nas regiões deste anúncio (mesma profissão, sem contar ele mesmo).
-- Uma renovação já paga também segura a vaga. O limite de 3 e a data em que abre vaga são calculados no site.
create or replace function ocupacao_destaque(p_perfil uuid)
returns table (regiao text, perfil_id uuid, ate timestamptz)
language sql stable set search_path = public as $$
  select r.slug, outro.id, max(d.fim)
  from perfis eu
  join perfil_regioes minha on minha.perfil_id = eu.id
  join regioes r on r.id = minha.regiao_id
  join perfis outro on outro.categoria_id = eu.categoria_id and outro.id <> eu.id and outro.status in ('publicado', 'em_revisao')
  join perfil_regioes dele on dele.perfil_id = outro.id and dele.regiao_id = minha.regiao_id
  join destaques d on d.perfil_id = outro.id and d.pagamento = 'pago' and d.fim > now()
    and (d.regioes is null or minha.regiao_id = any(d.regioes))
    and (d.categoria_id is null or d.categoria_id = eu.categoria_id)
  where eu.id = p_perfil
  group by r.slug, outro.id;
$$;
revoke execute on function ocupacao_destaque(uuid) from public, anon, authenticated;
grant execute on function ocupacao_destaque(uuid) to service_role;

-- 3. Plano Pro com prazo. Vazio (null) = sem prazo.
alter table usuarios add column if not exists pro_ate timestamptz;

create or replace function limite_plano(p_usuario uuid, p_tipo text) returns integer
language sql stable set search_path = public as $$
  select case when exists (
    select 1 from usuarios where id = p_usuario and plano = 'pro' and (pro_ate is null or pro_ate > now())
  ) then 10 else 1 end;
$$;

-- Quando o Pro acaba, os anúncios e vagas que já existem continuam podendo ser editados e aprovados.
-- O limite só vale para o que passa a ocupar um lugar novo.
create or replace function conferir_limite_perfil() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if old.status <> 'oculto' and old.usuario_id = new.usuario_id then return new; end if;
  end if;
  if new.status <> 'oculto' and (
    select count(*) from perfis
    where usuario_id = new.usuario_id and status <> 'oculto' and id <> new.id
  ) >= limite_plano(new.usuario_id, 'perfil') then
    raise exception 'limite_plano: o plano grátis permite 1 anúncio ativo' using errcode = 'P0001';
  end if;
  return new;
end $$;

create or replace function conferir_limite_vaga() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if old.status in ('em_revisao', 'aberta') and old.contratante_id = new.contratante_id then return new; end if;
  end if;
  if new.status in ('em_revisao', 'aberta') and (
    select count(*) from oportunidades
    where contratante_id = new.contratante_id and status in ('em_revisao', 'aberta') and id <> new.id
  ) >= limite_plano(new.contratante_id, 'vaga') then
    raise exception 'limite_plano: o plano grátis permite 1 vaga aberta por vez' using errcode = 'P0001';
  end if;
  return new;
end $$;
