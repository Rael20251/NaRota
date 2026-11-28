-- Dados de EXEMPLO (fictícios) para testar o site com o banco ligado.
-- Não rode em produção depois do lançamento.

insert into motoristas (codigo, nome) values ('DEMO', 'Motorista de demonstração');

with u as (
  insert into usuarios (nome_publico, telefone, aceitou_termos_em) values
    ('Maria S.', '5561900000001', now()),
    ('Seu Antônio', '5561900000002', now()),
    ('Buffet Sabor do Cerrado', '5561900000003', now())
  returning id, nome_publico
),
p as (
  insert into perfis (usuario_id, categoria_id, titulo, descricao, servicos, dias,
                      preco_min_centavos, preco_max_centavos, unidade_preco, nivel_verificacao, status)
  select u.id, c.id, x.titulo, x.descricao, x.servicos, x.dias, x.pmin, x.pmax, x.unidade, x.nivel, 'publicado'
  from u
  join (values
    ('Maria S.', 'diarista', 'Diarista · limpeza completa e organização',
     'Faço faxina completa e organização de armários. Levo meus panos e luvas.',
     array['Faxina completa','Organização','Passar roupa'], array['seg','qua','sex'], 16000, 20000, 'por diária', 2),
    ('Seu Antônio', 'reparos', 'Marido de aluguel · elétrica e hidráulica simples',
     'Troca de chuveiro, tomadas e torneiras. Levo ferramentas.',
     array['Elétrica simples','Hidráulica simples','Montagem'], array['seg','ter','qua','qui','sex','sab'], 8000, 15000, 'por visita', 2)
  ) as x(nome, cat, titulo, descricao, servicos, dias, pmin, pmax, unidade, nivel) on x.nome = u.nome_publico
  join categorias c on c.slug = x.cat
  returning id, titulo
)
insert into perfil_regioes (perfil_id, regiao_id)
select p.id, r.id from p
join regioes r on (p.titulo like 'Diarista%' and r.slug in ('aguas-claras','taguatinga'))
               or (p.titulo like 'Marido%' and r.slug in ('aguas-claras','asa-sul','taguatinga'));

insert into oportunidades (contratante_id, contratante_nome, categoria_id, regiao_id, titulo, descricao, quando,
                           remuneracao_centavos, unidade, requisitos, status)
select u.id, u.nome_publico, c.id, r.id, 'Garçom freelancer para casamento',
       'Evento para 150 convidados. Camisa social branca e calça preta.', 'Sábado, 05/12 · 18h às 00h',
       18000, 'pelo evento', 'Experiência em eventos', 'aberta'
from usuarios u, categorias c, regioes r
where u.nome_publico = 'Buffet Sabor do Cerrado' and c.slug = 'eventos' and r.slug = 'asa-norte';
