-- NaRota (08/12/2026): regras por profissão.
-- 1) Advogado sai do site: a OAB não permite anúncio de advogado em plataforma que indica ou encaminha clientes.
--    Anúncios e vagas que existirem ficam ocultos; a profissão só é apagada se nada mais a usar.
-- 2) "Portaria e segurança" vira "Portaria e zeladoria": segurança privada só por empresa autorizada pela
--    Polícia Federal (Lei 14.967/2024).
-- 3) Tabela privada habilitacoes: registro no conselho, certidões de antecedentes (só os códigos, apagados
--    depois da conferência) e o que a equipe precisa olhar com atenção. Só o servidor (service_role) acessa.

-- 1) Advogado ---------------------------------------------------------------
update perfis set status = 'oculto'
 where categoria_id = (select id from categorias where slug = 'advogado') and status <> 'oculto';
update oportunidades set status = 'oculta'
 where categoria_id = (select id from categorias where slug = 'advogado') and status in ('em_revisao', 'aberta');

delete from categorias c
 where c.slug = 'advogado'
   and not exists (select 1 from perfis where categoria_id = c.id)
   and not exists (select 1 from oportunidades where categoria_id = c.id)
   and not exists (select 1 from pedidos_orcamento where categoria_id = c.id)
   and not exists (select 1 from indicacoes_profissionais where categoria_id = c.id);

-- 2) Portaria ---------------------------------------------------------------
update categorias set nome = 'Portaria e zeladoria' where slug = 'seguranca';

-- 3) Habilitações -----------------------------------------------------------
create table if not exists habilitacoes (
  perfil_id                 uuid primary key references perfis(id) on delete cascade,
  -- Declaração de ter 18 anos ou mais (todo anúncio).
  maior_idade_em            timestamptz,
  -- Registro no conselho (CRC, CREF, CRN, CREFITO, COREN). Número de registro é público nos conselhos.
  conselho                  text check (conselho in ('CRC', 'CREF', 'CRN', 'CREFITO', 'COREN')),
  registro                  text check (char_length(registro) between 3 and 20),
  registro_uf               text check (registro_uf ~ '^[A-Z]{2}$'),
  registro_conferido_em     timestamptz,
  -- Quem só ajuda com MEI (sem CRC).
  assistente_mei            boolean not null default false,
  -- Códigos de validação das certidões (Polícia Federal e Justiça estadual). Apagados ao conferir.
  certidao_pf               text check (char_length(certidao_pf) between 4 and 60),
  certidao_estadual         text check (char_length(certidao_estadual) between 4 and 60),
  antecedentes_conferido_em timestamptz,
  -- Palavras que pedem atenção na revisão (ex.: "procedimento de enfermagem").
  atencao                   text[] not null default '{}',
  atualizado_em             timestamptz not null default now(),
  check ((conselho is null) = (registro is null))
);

alter table habilitacoes enable row level security;
revoke all on habilitacoes from anon, authenticated;
grant all on habilitacoes to service_role;
