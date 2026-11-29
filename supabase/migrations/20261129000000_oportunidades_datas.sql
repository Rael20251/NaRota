-- NaRota: tipo da oportunidade e data/horário estruturados.
-- O texto `quando` continua existindo (vagas antigas e exibição); o site passa a
-- montá-lo a partir dos campos novos.

alter table oportunidades add column if not exists tipo text not null default 'diaria'
  check (tipo in ('diaria', 'freelancer', 'temporaria', 'fixa'));
alter table oportunidades add column if not exists data_inicio date;
alter table oportunidades add column if not exists data_fim date;
alter table oportunidades add column if not exists hora_inicio time;
alter table oportunidades add column if not exists hora_fim time;
alter table oportunidades add column if not exists data_flexivel boolean not null default false;
alter table oportunidades add column if not exists horario_a_combinar boolean not null default false;
alter table oportunidades drop constraint if exists oportunidades_periodo_valido;
alter table oportunidades add constraint oportunidades_periodo_valido
  check (data_fim is null or data_inicio is null or data_fim >= data_inicio);

create index if not exists oportunidades_data on oportunidades (data_inicio) where status = 'aberta';

-- Visão: mesmas colunas de antes, mais as novas no fim.
create or replace view vw_oportunidades with (security_invoker = on) as
select
  o.id, o.status, o.contratante_nome, u.telefone as whatsapp,
  c.slug as categoria, r.slug as regiao,
  o.titulo, o.descricao, o.quando, o.remuneracao_centavos, o.unidade, o.requisitos,
  exists (select 1 from destaques d where d.oportunidade_id = o.id and d.pagamento = 'pago'
          and d.fim > now()) as destaque,
  o.criado_em,
  o.tipo, o.data_inicio, o.data_fim, o.hora_inicio, o.hora_fim, o.data_flexivel, o.horario_a_combinar
from oportunidades o
join usuarios u on u.id = o.contratante_id and u.ativo
join categorias c on c.id = o.categoria_id
join regioes r on r.id = o.regiao_id;

revoke all on vw_oportunidades from anon, authenticated;
grant all on vw_oportunidades to service_role;
