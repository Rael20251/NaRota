-- Modo concierge do lançamento: o pedido de orçamento é guardado mesmo quando ainda não há
-- profissional na categoria e na região. A equipe vê esses pedidos no /admin, chama a pessoa
-- no WhatsApp e marca como atendido.

alter table pedidos_orcamento add column if not exists atendido_em timestamptz;
create index if not exists pedidos_orcamento_abertos on pedidos_orcamento (criado_em desc) where atendido_em is null;
