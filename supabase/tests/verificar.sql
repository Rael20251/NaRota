-- Verificações do banco. Rode depois da migração e do seed.sql.
-- Cada bloco falha com uma mensagem clara se a regra não for respeitada.
\set ON_ERROR_STOP on

do $$ begin
  assert (select count(*) from vw_perfis where status = 'publicado') >= 2, 'seed deveria ter 2 perfis publicados';
  assert (select count(*) from vw_oportunidades where status = 'aberta') >= 1, 'seed deveria ter 1 vaga aberta';
end $$;

-- QR: conta só códigos cadastrados
select registrar_acesso_qr('demo');
select registrar_acesso_qr('naoexiste');
do $$ begin
  assert (select count(*) from acessos_qr) = 1, 'só o código DEMO deveria contar acesso';
end $$;

-- Avaliação fica oculta até as duas partes avaliarem
insert into pedidos_contato (perfil_id, motorista_id, estado_contratante, estado_profissional)
  select p.id, (select id from motoristas where codigo = 'DEMO'), 'fechou', 'fechou'
  from perfis p where titulo like 'Diarista%' limit 1;
insert into avaliacoes (pedido_id, papel, autor_rotulo, nota, moderacao)
  select id, 'profissional', 'Cliente pelo NaRota', 5, 'publicada' from pedidos_contato;
do $$ begin
  assert (select num_avaliacoes from vw_perfis where titulo like 'Diarista%' limit 1) = 0, 'avaliação apareceu antes da outra parte avaliar';
end $$;
insert into avaliacoes (pedido_id, papel, autor_rotulo, nota, moderacao)
  select id, 'contratante', 'Profissional pelo NaRota', 4, 'publicada' from pedidos_contato;
do $$ begin
  assert (select num_avaliacoes from vw_perfis where titulo like 'Diarista%' limit 1) = 1, 'avaliação deveria aparecer depois das duas';
  assert (select nota_media from vw_perfis where titulo like 'Diarista%' limit 1) = 5, 'média errada';
  assert (select contratado_por_vizinhos from vw_perfis where titulo like 'Diarista%' limit 1) = 1, 'contratações erradas';
end $$;

-- Avaliação pendente de moderação não aparece
update avaliacoes set moderacao = 'pendente' where papel = 'profissional';
do $$ begin
  assert (select num_avaliacoes from vw_perfis where titulo like 'Diarista%' limit 1) = 0, 'avaliação pendente apareceu';
end $$;

-- Painel do motorista: 8 semanas, com o acesso e o contato desta semana
do $$ begin
  assert (select count(*) from metricas_motorista('demo')) = 8, 'deveria ter 8 semanas';
  assert (select sum(acessos) from metricas_motorista('demo')) = 1, 'acessos do motorista errados';
  assert (select sum(contatos) from metricas_motorista('demo')) = 1, 'contatos do motorista errados';
end $$;

-- Telefone em formato errado é recusado
do $$ begin
  begin
    insert into usuarios (nome_publico, telefone) values ('Teste', '(61) 9999');
    raise exception 'telefone inválido foi aceito';
  exception when check_violation then null;
  end;
end $$;

-- A chave pública (anon) não lê nada direto
set role anon;
do $$ begin
  begin
    perform 1 from vw_perfis limit 1;
    raise exception 'anon conseguiu ler vw_perfis';
  exception when insufficient_privilege then null;
  end;
  begin
    perform registrar_acesso_qr('demo');
    raise exception 'anon conseguiu chamar registrar_acesso_qr';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

\echo 'Banco OK: todas as verificações passaram.'
