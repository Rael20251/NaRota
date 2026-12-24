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


-- Contas: plano grátis permite 1 anúncio ativo e 1 vaga aberta
do $$
declare u uuid;
begin
  insert into usuarios (nome_publico, email, auth_id) values ('Conta Teste', 'teste@exemplo.com', null) returning id into u;
  insert into perfis (usuario_id, categoria_id, titulo, descricao) values (u, 1, 'Primeiro', 'Primeiro anúncio de teste');
  begin
    insert into perfis (usuario_id, categoria_id, titulo, descricao) values (u, 1, 'Segundo', 'Segundo anúncio de teste');
    raise exception 'o plano grátis aceitou 2 anúncios';
  exception when raise_exception then
    if sqlerrm not like 'limite_plano%' then raise; end if;
  end;
  -- Anúncio escondido não conta
  update perfis set status = 'oculto' where usuario_id = u;
  insert into perfis (usuario_id, categoria_id, titulo, descricao) values (u, 1, 'Segundo', 'Segundo anúncio de teste');
  -- Plano pro aceita mais
  update usuarios set plano = 'pro' where id = u;
  insert into perfis (usuario_id, categoria_id, titulo, descricao) values (u, 1, 'Terceiro', 'Terceiro anúncio de teste');
  update usuarios set plano = 'gratis' where id = u;

  insert into oportunidades (contratante_id, contratante_nome, categoria_id, regiao_id, titulo, descricao, quando)
    values (u, 'Teste', 1, 1, 'Vaga 1', 'Primeira vaga de teste', 'sábado');
  begin
    insert into oportunidades (contratante_id, contratante_nome, categoria_id, regiao_id, titulo, descricao, quando)
      values (u, 'Teste', 1, 1, 'Vaga 2', 'Segunda vaga de teste', 'sábado');
    raise exception 'o plano grátis aceitou 2 vagas abertas';
  exception when raise_exception then
    if sqlerrm not like 'limite_plano%' then raise; end if;
  end;
  update oportunidades set status = 'encerrada' where contratante_id = u;
  insert into oportunidades (contratante_id, contratante_nome, categoria_id, regiao_id, titulo, descricao, quando)
    values (u, 'Teste', 1, 1, 'Vaga 2', 'Segunda vaga de teste', 'sábado');
end $$;

-- Conta sem WhatsApp é aceita; o mesmo número em duas contas com login, não
do $$ begin
  insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000a1'), ('00000000-0000-0000-0000-0000000000a2');
  insert into usuarios (nome_publico, auth_id, telefone) values ('Conta A', '00000000-0000-0000-0000-0000000000a1', '5561999990001');
  begin
    insert into usuarios (nome_publico, auth_id, telefone) values ('Conta B', '00000000-0000-0000-0000-0000000000a2', '5561999990001');
    raise exception 'o mesmo WhatsApp entrou em duas contas';
  exception when unique_violation then null;
  end;
end $$;

-- Motorista pendente não conta acesso pelo QR; aprovado conta
do $$
declare antes bigint;
begin
  insert into motoristas (codigo, nome, status, ativo) values ('PENDENTE1', 'Motorista Pendente', 'pendente', false);
  select count(*) into antes from acessos_qr;
  perform registrar_acesso_qr('pendente1');
  assert (select count(*) from acessos_qr) = antes, 'motorista pendente contou acesso';
  update motoristas set status = 'ativo', ativo = true where codigo = 'PENDENTE1';
  perform registrar_acesso_qr('pendente1');
  assert (select count(*) from acessos_qr) = antes + 1, 'motorista aprovado não contou acesso';
end $$;

-- Anti-spam: a 4ª tentativa dentro da janela é barrada
do $$ begin
  assert permitir_tentativa('teste', 3, 60) and permitir_tentativa('teste', 3, 60) and permitir_tentativa('teste', 3, 60), 'barrou cedo demais';
  assert not permitir_tentativa('teste', 3, 60), 'não barrou a 4ª tentativa';
end $$;


-- Vagas: data e horário estruturados aparecem na visão; período inválido é recusado
do $$
declare u uuid; v uuid;
begin
  insert into usuarios (nome_publico, telefone) values ('Contratante Datas', '5561988887777') returning id into u;
  insert into oportunidades (contratante_id, contratante_nome, categoria_id, regiao_id, titulo, descricao, quando, tipo, data_inicio, hora_inicio, status)
    values (u, 'Teste', 1, 1, 'Garçom', 'Vaga com data estruturada', 'Sáb, 05/12 · 18h', 'freelancer', current_date + 3, '18:00', 'aberta')
    returning id into v;
  assert (select tipo from vw_oportunidades where id = v) = 'freelancer', 'tipo não chegou na visão';
  assert (select data_inicio from vw_oportunidades where id = v) = current_date + 3, 'data não chegou na visão';
  begin
    update oportunidades set data_fim = current_date where id = v;
    raise exception 'aceitou data final antes da inicial';
  exception when check_violation then null;
  end;
  begin
    update oportunidades set tipo = 'bico' where id = v;
    raise exception 'aceitou tipo inválido';
  exception when check_violation then null;
  end;
end $$;


-- Alertas: o mesmo anúncio não é avisado duas vezes para o mesmo alerta
do $$
declare a uuid; alvo uuid := gen_random_uuid();
begin
  insert into alertas_busca (tipo, categoria, email, token, consentiu_em)
    values ('perfil', 'diarista', 'alerta@exemplo.com', 'token-de-teste-1234567890', now()) returning id into a;
  insert into alertas_enviados (alerta_id, alvo_id) values (a, alvo);
  begin
    insert into alertas_enviados (alerta_id, alvo_id) values (a, alvo);
    raise exception 'aviso duplicado foi aceito';
  exception when unique_violation then null;
  end;
end $$;

-- Pagamentos: o destaque só liga uma vez e o segundo empilha depois do primeiro
do $$
declare pf uuid; a uuid; b uuid; ra destaques%rowtype; rb destaques%rowtype;
begin
  select id into pf from perfis limit 1;
  insert into destaques (perfil_id, produto, valor_centavos) values (pf, 'perfil_7d', 490) returning id into a;
  insert into destaques (perfil_id, produto, valor_centavos) values (pf, 'perfil_30d', 1490) returning id into b;
  if not ativar_destaque(a) then raise exception 'ativar_destaque não ativou o pendente'; end if;
  if ativar_destaque(a) then raise exception 'ativar_destaque ativou duas vezes'; end if;
  perform ativar_destaque(b);
  select * into ra from destaques where id = a;
  select * into rb from destaques where id = b;
  if ra.pagamento <> 'pago' or ra.fim - ra.inicio <> interval '7 days' then raise exception 'destaque de 7 dias errado'; end if;
  if rb.inicio <> ra.fim or rb.fim - rb.inicio <> interval '30 days' then raise exception 'destaque não empilhou'; end if;
  begin
    insert into destaques (perfil_id, produto, valor_centavos, provedor, provedor_id) values (pf, 'perfil_7d', 490, 'mercadopago', 'x1');
    insert into destaques (perfil_id, produto, valor_centavos, provedor, provedor_id) values (pf, 'perfil_7d', 490, 'mercadopago', 'x1');
    raise exception 'aceitou o mesmo pagamento duas vezes';
  exception when unique_violation then null;
  end;
  delete from destaques where perfil_id = pf;
end $$;

-- WhatsApp: confirmar o telefone dá o selo (perfis atuais e novos); todo contato tem tokens
do $$
declare u uuid; tel text; pf uuid; nivel smallint; pc pedidos_contato%rowtype;
begin
  select id, telefone into u, tel from usuarios where telefone is not null and exists (select 1 from perfis where usuario_id = usuarios.id) limit 1;
  update perfis set nivel_verificacao = 0 where usuario_id = u;
  perform confirmar_telefone(tel);
  select min(nivel_verificacao) into nivel from perfis where usuario_id = u;
  if nivel < 1 then raise exception 'confirmar_telefone não deu o selo'; end if;
  insert into perfis (usuario_id, categoria_id, titulo, descricao, status)
    values (u, (select id from categorias limit 1), 'Teste selo', 'Teste', 'oculto') returning id into pf;
  if (select nivel_verificacao from perfis where id = pf) < 1 then raise exception 'perfil novo sem selo de telefone'; end if;
  delete from perfis where id = pf;
  delete from telefones_confirmados where telefone = tel;
  insert into pedidos_contato (perfil_id) values ((select id from perfis limit 1)) returning * into pc;
  if pc.token_dono !~ '^[0-9a-f]{32}$' or pc.token_clicou !~ '^[0-9a-f]{32}$' or pc.token_dono = pc.token_clicou then
    raise exception 'tokens do contato inválidos';
  end if;
  delete from pedidos_contato where id = pc.id;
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
  begin
    perform 1 from alertas_busca limit 1;
    raise exception 'anon conseguiu ler alertas_busca';
  exception when insufficient_privilege then null;
  end;
  begin
    perform confirmar_telefone('5561999990000');
    raise exception 'anon conseguiu chamar confirmar_telefone';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from codigos_telefone limit 1;
    raise exception 'anon conseguiu ler codigos_telefone';
  exception when insufficient_privilege then null;
  end;
  begin
    perform ativar_destaque(gen_random_uuid());
    raise exception 'anon conseguiu chamar ativar_destaque';
  exception when insufficient_privilege then null;
  end;
  begin
    perform permitir_tentativa('x', 1, 1);
    raise exception 'anon conseguiu chamar permitir_tentativa';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;


-- Ideias dos concorrentes: visitas, fotos, comparecimento e "responde rápido"
do $$
declare p uuid; u uuid; ped uuid;
begin
  select id, usuario_id into p, u from perfis where status = 'publicado' and titulo like 'Diarista%' limit 1;
  perform registrar_visita_perfil(p);
  perform registrar_visita_perfil(p);
  assert (select visitas from perfil_visitas where perfil_id = p) = 2, 'visitas do perfil erradas';

  -- Foto só aparece depois de aprovada
  insert into perfil_fotos (perfil_id, caminho) values (p, p || '/a.jpg');
  assert (select cardinality(fotos) from vw_perfis where id = p) = 0, 'foto pendente apareceu';
  update perfil_fotos set status = 'aprovada' where perfil_id = p;
  assert (select cardinality(fotos) from vw_perfis where id = p) = 1, 'foto aprovada não apareceu';

  -- Comparecimento: conta só quem o contratante respondeu (e, desde 20261204, com o profissional tendo confirmado "fechou")
  insert into pedidos_contato (perfil_id, data_servico, compareceu, estado_profissional) values (p, current_date - 1, true, 'fechou') returning id into ped;
  insert into pedidos_contato (perfil_id, data_servico, compareceu, estado_profissional) values (p, current_date - 2, false, 'fechou');
  insert into pedidos_contato (perfil_id, data_servico) values (p, current_date + 1);
  assert (select compareceu_vezes from vw_perfis where id = p) = 1, 'comparecimento errado';
  assert (select comparecimento_total from vw_perfis where id = p) = 2, 'total de comparecimento errado';

  -- Pausar não tira o perfil da visão
  update perfis set pausado = true where id = p;
  assert (select pausado from vw_perfis where id = p), 'pausa não apareceu';
  update perfis set pausado = false where id = p;

  -- Convite: todo usuário tem código, e ele é único
  assert (select count(*) from usuarios where codigo_convite is null) = 0, 'usuário sem código de convite';

  -- Aviso sai uma vez só
  insert into avisos_enviados (chave) values ('teste:1');
  begin
    insert into avisos_enviados (chave) values ('teste:1');
    raise exception 'aviso repetido foi aceito';
  exception when unique_violation then null;
  end;
end $$;

-- Turnos, agenda, buscas e painel dos motoristas (20261202000000)
select registrar_busca('diarista', 'asa-sul', false);
select registrar_busca('diarista', 'asa-sul', false);
select registrar_busca('', '', true);
do $$
declare u uuid;
begin
  assert (select total from buscas_dia where categoria = 'diarista' and regiao = 'asa-sul' and not com_texto) = 2, 'busca deveria somar 2';
  assert (select sum(total) from buscas_dia) = 3, 'total de buscas errado';
  assert (select acessos from painel_motoristas() where codigo = 'DEMO') >= 1, 'painel do motorista sem o acesso do QR';
  assert (select contatos from painel_motoristas() where codigo = 'DEMO') >= 1, 'painel do motorista sem o contato';
  assert not exists (select 1 from categorias where slug = 'advogado'), 'advogado saiu em 08/12/2026';
  assert (select nome from categorias where slug = 'seguranca') = 'Portaria e zeladoria', 'portaria sem o nome novo';

  update perfis set turnos = array['manha', 'tarde'] where titulo like 'Diarista%';
  assert (select turnos from vw_perfis where titulo like 'Diarista%' limit 1) = array['manha', 'tarde'], 'turnos não chegaram na visão';
  begin
    update perfis set turnos = array['madrugada'] where titulo like 'Diarista%';
    raise exception 'turno inválido foi aceito';
  exception when check_violation then null;
  end;

  select id into u from usuarios limit 1;
  insert into agenda_itens (usuario_id, dia, turno, hora, cliente, local) values (u, current_date + 1, 'manha', '08:30', 'Dona Maria', 'Asa Sul');
  begin
    insert into agenda_itens (usuario_id, dia, turno, hora) values (u, current_date, 'manha', '8h');
    raise exception 'hora inválida foi aceita';
  exception when check_violation then null;
  end;
end $$;

-- Segurança (20261203): anon não tem permissão em nenhuma tabela nem função do schema public
do $$
declare n integer;
begin
  select count(*) into n from information_schema.role_table_grants
   where table_schema = 'public' and grantee in ('anon', 'authenticated');
  if n > 0 then raise exception 'anon/authenticated ainda têm % permissões em tabelas', n; end if;
  select count(*) into n from pg_proc p join pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public' and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'));
  if n > 0 then raise exception 'anon/authenticated ainda executam % funções', n; end if;
end $$;
set role anon;
do $$ begin
  begin
    truncate table perfis;
    raise exception 'anon conseguiu apagar a tabela perfis';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
-- Bloqueio do /admin: 3 senhas erradas com limite 3 bloqueiam; outra chave segue livre.
select permitir_tentativa('admin:teste', 1000, 15) from generate_series(1, 3);
do $$ begin
  if not admin_bloqueado('admin:teste', 3, 15) then raise exception 'admin_bloqueado não bloqueou'; end if;
  if admin_bloqueado('admin:outro', 3, 15) then raise exception 'admin_bloqueado bloqueou chave errada'; end if;
end $$;
delete from tentativas where chave = 'admin:teste';

-- Auditoria (20261204): selo cai se o telefone muda para número não confirmado; números públicos só com os dois lados
do $$
declare u uuid; pf uuid; n integer; v record;
begin
  insert into usuarios (nome_publico, email, telefone) values ('Selo Teste', 'selo@exemplo.com', '5561911110001') returning id into u;
  perform confirmar_telefone('5561911110001');
  insert into perfis (usuario_id, categoria_id, titulo, descricao, status) values (u, 1, 'Selo', 'Anúncio do teste do selo', 'publicado') returning id into pf;
  select nivel_verificacao into n from perfis where id = pf;
  if n <> 1 then raise exception 'selo não foi dado ao número confirmado (nivel %)', n; end if;
  update usuarios set telefone = '5561911110002' where id = u;
  select nivel_verificacao into n from perfis where id = pf;
  if n <> 0 then raise exception 'selo continuou depois de trocar para número não confirmado (nivel %)', n; end if;
  update usuarios set telefone = '5561911110001' where id = u;
  select nivel_verificacao into n from perfis where id = pf;
  if n <> 1 then raise exception 'selo não voltou com o número confirmado (nivel %)', n; end if;

  -- Só quem clicou disse "fechou" e "não compareceu": não conta nos números públicos.
  insert into pedidos_contato (perfil_id, estado_contratante, estado_profissional, data_servico, compareceu)
    values (pf, 'fechou', 'aberto', current_date, false);
  select * into v from vw_perfis where id = pf;
  if v.contratado_por_vizinhos <> 0 or v.comparecimento_total <> 0 then
    raise exception 'contato de um lado só contou (% contratados, % comparecimentos)', v.contratado_por_vizinhos, v.comparecimento_total;
  end if;
  -- Os dois lados confirmaram: conta.
  insert into pedidos_contato (perfil_id, estado_contratante, estado_profissional, data_servico, compareceu)
    values (pf, 'fechou', 'fechou', current_date, true);
  select * into v from vw_perfis where id = pf;
  if v.contratado_por_vizinhos <> 1 or v.compareceu_vezes <> 1 or v.comparecimento_total <> 1 then
    raise exception 'contato confirmado pelos dois lados não contou';
  end if;
  delete from pedidos_contato where perfil_id = pf;
  delete from perfis where id = pf;
  delete from usuarios where id = u;
end $$;

-- Identidade (20261205): aprovar dá nível 2, apaga os caminhos, vale para anúncio novo; recusar não dá selo
do $$
declare u uuid; pf uuid; pf2 uuid; v uuid; n integer; r record;
begin
  insert into usuarios (nome_publico, email, telefone) values ('Doc Teste', 'doc@exemplo.com', '5561911120001') returning id into u;
  insert into perfis (usuario_id, categoria_id, titulo, descricao, status) values (u, 1, 'Doc', 'Anúncio do teste de identidade', 'publicado') returning id into pf;
  insert into verificacoes_identidade (usuario_id, doc_caminho, selfie_caminho) values (u, 'a/doc.jpg', 'a/selfie.jpg') returning id into v;
  begin
    insert into verificacoes_identidade (usuario_id, doc_caminho, selfie_caminho) values (u, 'b/doc.jpg', 'b/selfie.jpg');
    raise exception 'aceitou dois pedidos pendentes da mesma pessoa';
  exception when unique_violation then null;
  end;
  select * into r from decidir_verificacao(v, false, 'ilegível');
  if r.doc_caminho <> 'a/doc.jpg' then raise exception 'recusa não devolveu os caminhos para apagar'; end if;
  select nivel_verificacao into n from perfis where id = pf;
  if n <> 0 then raise exception 'recusa deu selo (nivel %)', n; end if;
  insert into verificacoes_identidade (usuario_id, doc_caminho, selfie_caminho) values (u, 'c/doc.jpg', 'c/selfie.jpg') returning id into v;
  perform decidir_verificacao(v, true, null);
  select nivel_verificacao into n from perfis where id = pf;
  if n <> 2 then raise exception 'aprovação não deu nível 2 (nivel %)', n; end if;
  if exists (select 1 from verificacoes_identidade where usuario_id = u and (doc_caminho is not null or selfie_caminho is not null)) then
    raise exception 'caminhos das imagens ficaram no banco depois da decisão';
  end if;
  if exists (select 1 from decidir_verificacao(v, false, null)) then raise exception 'decidiu duas vezes o mesmo pedido'; end if;
  select nivel_verificacao into n from perfis where id = pf;
  if n <> 2 then raise exception 'segunda decisão mexeu no selo (nivel %)', n; end if;
  -- Trocar o telefone por um não confirmado não derruba o nível 2.
  update usuarios set telefone = '5561911120002' where id = u;
  select nivel_verificacao into n from perfis where id = pf;
  if n <> 2 then raise exception 'troca de telefone derrubou o nível 2 (nivel %)', n; end if;
  delete from perfis where id = pf;  -- plano grátis: 1 anúncio
  insert into perfis (usuario_id, categoria_id, titulo, descricao, status) values (u, 2, 'Doc 2', 'Segundo anúncio do teste', 'em_revisao') returning id into pf2;
  select nivel_verificacao into n from perfis where id = pf2;
  if n <> 2 then raise exception 'anúncio novo não nasceu com nível 2 (nivel %)', n; end if;
  delete from usuarios where id = u;
  if exists (select 1 from verificacoes_identidade where usuario_id = u) then raise exception 'pedido de identidade ficou depois de apagar a conta'; end if;
end $$;

-- Destaque: vale só na região e na profissão compradas, ocupa a vaga dos outros e não a própria
do $$
declare u1 uuid; u2 uuid; a uuid; b uuid; rs text[];
  c1 smallint; c2 smallint;
begin
  select min(id), max(id) into c1, c2 from categorias where slug in ('pintor', 'encanador');
  insert into usuarios (nome_publico) values ('Destaque A') returning id into u1;
  insert into usuarios (nome_publico) values ('Destaque B') returning id into u2;
  insert into perfis (usuario_id, categoria_id, titulo, descricao, status) values (u1, c1, 'Anúncio A', 'Anúncio com destaque comprado', 'publicado') returning id into a;
  insert into perfis (usuario_id, categoria_id, titulo, descricao, status) values (u2, c1, 'Anúncio B', 'Anúncio que quer comprar o destaque', 'publicado') returning id into b;
  insert into perfil_regioes (perfil_id, regiao_id) values (a, 1), (a, 2), (b, 1), (b, 2);
  insert into destaques (perfil_id, produto, valor_centavos, regioes, categoria_id) values (a, 'perfil_30d', 1490, '{1}', c1);
  assert (select destaque_regioes from vw_perfis where id = a) = '{}', 'Pix pendente ligou o destaque';
  assert not exists (select 1 from ocupacao_destaque(b)), 'Pix pendente ocupou vaga';
  perform ativar_destaque((select id from destaques where perfil_id = a));
  select destaque_regioes into rs from vw_perfis where id = a;
  assert rs = array(select slug from regioes where id = 1), 'destaque saiu da região comprada';
  assert (select count(*) from ocupacao_destaque(b)) = 1, 'a vaga ocupada não apareceu para o outro anúncio';
  assert not exists (select 1 from ocupacao_destaque(a)), 'o anúncio ocupou a própria vaga';
  update perfis set categoria_id = c2 where id = a;
  assert (select destaque_regioes from vw_perfis where id = a) = '{}', 'destaque passou para outra profissão';
  assert not exists (select 1 from ocupacao_destaque(b)), 'destaque de outra profissão ocupou vaga';
  update perfis set categoria_id = c1 where id = a;
  -- Destaque antigo, sem região marcada, continua valendo em todas
  update destaques set regioes = null, categoria_id = null where perfil_id = a;
  assert (select cardinality(destaque_regioes) from vw_perfis where id = a) = 2, 'destaque antigo perdeu regiões';
  delete from usuarios where id in (u1, u2);
end $$;

-- Pro com prazo: libera mais anúncios; depois do fim, os que existem seguem, mas não cabe outro
do $$
declare u uuid; p2 uuid;
begin
  insert into usuarios (nome_publico, plano, pro_ate) values ('Fundador', 'pro', now() + interval '1 day') returning id into u;
  insert into perfis (usuario_id, categoria_id, titulo, descricao) values (u, 1, 'Primeiro', 'Primeiro anúncio de teste');
  insert into perfis (usuario_id, categoria_id, titulo, descricao) values (u, 2, 'Segundo', 'Segundo anúncio de teste') returning id into p2;
  update usuarios set pro_ate = now() - interval '1 day' where id = u;
  update perfis set status = 'publicado' where id = p2;
  begin
    insert into perfis (usuario_id, categoria_id, titulo, descricao) values (u, 3, 'Terceiro', 'Terceiro anúncio de teste');
    raise exception 'o Pro vencido aceitou outro anúncio';
  exception when raise_exception then
    if sqlerrm not like 'limite_plano%' then raise; end if;
  end;
  update perfis set status = 'oculto' where id = p2;
  begin
    update perfis set status = 'publicado' where id = p2;
    raise exception 'o Pro vencido reabriu um anúncio escondido';
  exception when raise_exception then
    if sqlerrm not like 'limite_plano%' then raise; end if;
  end;
  delete from usuarios where id = u;
end $$;

-- Edição sem tirar do ar (20261224): só a versão lida entra, tudo de uma vez, e só em anúncio publicado
do $$
declare u uuid; pf uuid; v1 uuid; v2 uuid := gen_random_uuid(); r record; n integer;
begin
  insert into usuarios (nome_publico, email, telefone) values ('Edição Teste', 'edicao@exemplo.com', '5561911130001') returning id into u;
  insert into perfis (usuario_id, categoria_id, titulo, descricao, status) values (u, 1, 'Antes', 'Texto aprovado antes', 'publicado') returning id into pf;
  insert into perfil_regioes select pf, id from regioes order by id limit 2;
  insert into edicoes_perfil (perfil_id, categoria_id, tipo, titulo, descricao, servicos, unidade_preco, regioes)
    values (pf, 2, 'trabalho', 'Depois', 'Texto novo', '{a,b}', 'por hora', array(select id from regioes order by id desc limit 1)) returning versao into v1;
  -- A pessoa mudou de novo depois que a equipe leu.
  update edicoes_perfil set versao = v2, titulo = 'Depois 2' where perfil_id = pf;
  if aplicar_edicao_perfil(pf, v1) then raise exception 'aprovou uma versão que ninguém leu'; end if;
  select titulo into r from perfis where id = pf;
  if r.titulo <> 'Antes' then raise exception 'versão velha mexeu no anúncio'; end if;
  update perfis set status = 'oculto' where id = pf;
  if aplicar_edicao_perfil(pf, v2) then raise exception 'aplicou edição em anúncio fora do ar'; end if;
  update perfis set status = 'publicado' where id = pf;
  if not aplicar_edicao_perfil(pf, v2) then raise exception 'não aplicou a versão certa'; end if;
  select titulo, tipo, categoria_id, status, unidade_preco into r from perfis where id = pf;
  if r.titulo <> 'Depois 2' or r.tipo <> 'trabalho' or r.categoria_id <> 2 or r.status <> 'publicado' or r.unidade_preco <> 'por hora' then
    raise exception 'edição aplicada pela metade: %', r;
  end if;
  select count(*) into n from perfil_regioes where perfil_id = pf;
  if n <> 1 then raise exception 'cidades da edição erradas (%)', n; end if;
  if exists (select 1 from edicoes_perfil where perfil_id = pf) then raise exception 'edição aprovada ficou na fila'; end if;
  if has_table_privilege('anon', 'edicoes_perfil', 'select') or has_function_privilege('anon', 'aplicar_edicao_perfil(uuid, uuid)', 'execute')
     or has_function_privilege('authenticated', 'aplicar_edicao_perfil(uuid, uuid)', 'execute') then
    raise exception 'público alcança as edições';
  end if;
  if not has_function_privilege('service_role', 'aplicar_edicao_perfil(uuid, uuid)', 'execute') then raise exception 'o site não consegue aprovar edição'; end if;
  delete from usuarios where id = u;
end $$;


-- Lojas parceiras (20261225): 1 por ramo e região, Pix soma dias uma vez só, números e acesso fechado
do $$
declare a uuid; b uuid; p uuid; r record; fim1 timestamptz;
begin
  insert into lojas (nome, telefone, ramo, regioes, slug, status, ativa_ate) values ('Loja A', '5561911140001', 'tintas', '{asa-sul,asa-norte}', 'loja-a', 'ativa', now() + interval '10 days') returning id into a;
  insert into lojas (nome, telefone, ramo, regioes) values ('Loja B', '5561911140002', 'tintas', '{asa-norte}') returning id into b;
  begin
    update lojas set status = 'ativa', slug = 'loja-b', ativa_ate = now() + interval '30 days' where id = b;
    raise exception 'duas lojas do mesmo ramo na mesma região';
  exception when raise_exception then
    if sqlerrm not like 'loja_ocupada%' then raise; end if;
  end;
  update lojas set status = 'ativa', slug = 'loja-b', ativa_ate = now() + interval '30 days', regioes = '{guara}' where id = b;
  insert into lojas_pagamentos (loja_id, valor_centavos) values (a, 9900) returning id into p;
  assert ativar_pagamento_loja(p), 'pagamento da loja não ativou';
  select ativa_ate into fim1 from lojas where id = a;
  assert fim1 > now() + interval '39 days' and fim1 < now() + interval '41 days', 'pagamento não somou 30 dias ao fim atual';
  assert not ativar_pagamento_loja(p), 'notificação repetida somou dias de novo';
  assert (select ativa_ate from lojas where id = a) = fim1, 'fim mudou na repetição';
  assert estornar_pagamento_loja(p) and not estornar_pagamento_loja(p), 'estorno da loja errado';
  assert (select ativa_ate from lojas where id = a) = fim1 - interval '30 days', 'estorno não tirou os dias';
  perform contar_loja(array[a, b], 'vista'); perform contar_loja(array[a], 'vista'); perform contar_loja(array[a], 'chamada'); perform contar_loja(array[a], 'outra');
  insert into acessos_origem (origem, novo) values ('loja-loja-a', true), ('loja-loja-a', false);
  select * into r from relatorio_loja(a);
  assert r.vistas_30d = 2 and r.vistas = 2 and r.aberturas = 0 and r.chamadas = 1 and r.cartaz = 1 and r.anuncios = 0, 'relatório da loja errado: ' || r::text;
  assert (select count(*) from relatorio_loja(gen_random_uuid())) = 0, 'relatório de loja que não existe';
  if has_table_privilege('anon', 'lojas', 'select') or has_table_privilege('authenticated', 'lojas_pagamentos', 'select')
     or has_function_privilege('anon', 'ativar_pagamento_loja(uuid)', 'execute') or has_function_privilege('authenticated', 'relatorio_loja(uuid)', 'execute') then
    raise exception 'público alcança os dados das lojas';
  end if;
  delete from acessos_origem where origem = 'loja-loja-a';
  delete from lojas where id in (a, b);
end $$;

-- Bloquear conta e recados da moderação (20261224120000)
do $$
declare u uuid; pf uuid; v uuid; t text; b boolean;
begin
  insert into usuarios (nome_publico, email, telefone) values ('Bloqueio Teste', 'bloqueio@exemplo.com', '5561911140001') returning id into u;
  insert into perfis (usuario_id, categoria_id, titulo, descricao, status) values (u, 1, 'Anúncio', 'Texto do anúncio', 'publicado') returning id into pf;
  insert into oportunidades (contratante_id, contratante_nome, categoria_id, regiao_id, titulo, descricao, quando, status)
    values (u, 'Contratante', 1, (select id from regioes limit 1), 'Vaga', 'Descrição da vaga', 'Sábado', 'aberta') returning id into v;
  insert into recados_moderacao (perfil_id, motivo) values (pf, 'Falta dizer o que você faz');
  begin
    insert into recados_moderacao (perfil_id, oportunidade_id, motivo) values (pf, v, 'dois alvos');
    raise exception 'aceitou recado com dois alvos';
  exception when check_violation then null;
  end;
  -- Um anúncio antigo, já recusado: ao desbloquear, só cabe um no plano grátis.
  insert into perfis (usuario_id, categoria_id, titulo, descricao, status, criado_em) values (u, 1, 'Antigo', 'Texto recusado antes', 'oculto', now() - interval '9 days');
  if not bloquear_conta(u, 'golpe') then raise exception 'não bloqueou'; end if;
  select ativo into b from usuarios where id = u;
  select status::text into t from perfis where id = pf;
  if b or t <> 'oculto' then raise exception 'conta bloqueada continuou no ar (% %)', b, t; end if;
  select status::text into t from oportunidades where id = v;
  if t <> 'oculta' then raise exception 'vaga de conta bloqueada continuou no ar (%)', t; end if;
  if not desbloquear_conta(u) then raise exception 'não desbloqueou'; end if;
  select status::text into t from perfis where id = pf;
  if t <> 'em_revisao' then raise exception 'anúncio voltou sem revisão (%)', t; end if;
  if desbloquear_conta(u) then raise exception 'desbloqueou quem não estava bloqueado'; end if;
  if has_table_privilege('anon', 'contas_bloqueadas', 'select') or has_function_privilege('anon', 'bloquear_conta(uuid, text)', 'execute')
     or has_function_privilege('authenticated', 'desbloquear_conta(uuid)', 'execute') then
    raise exception 'público alcança o bloqueio de contas';
  end if;
  delete from usuarios where id = u;
end $$;

\echo 'Banco OK: todas as verificações passaram.'
