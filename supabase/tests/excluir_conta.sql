-- Teste da exclusão definitiva de conta. Roda em transação com rollback: nada fica gravado.

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('77777777-7777-4777-8777-777777777778', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'conta-excluir@exemplo.test', 'x', now(),
  '{"provider":"email","providers":["email"]}', '{"nome":"Pessoa Fictícia","aceitou_termos":true}', now(), now());

do $$
declare
  v_id uuid := '77777777-7777-4777-8777-777777777778';
  v_assinante uuid;
  v_pago uuid;
  v_auditoria uuid;
  v_plano uuid := (select id from public.planos limit 1);
  v_retorno jsonb;
begin
  select id into v_assinante from public.assinantes where usuario_id = v_id;
  insert into public.assinaturas (assinante_id, plano_id, situacao, inicio, vencimento, recorrente, condicoes) values (v_assinante, v_plano, 'ativa', current_date, current_date + 30, false, '{}');
  insert into public.pagamentos (codigo, assinante_id, operacao, condicoes, metodo, parcelas, valor_centavos, situacao, chave_idempotencia, confirmado_em)
  values ('TESTE-EXC-1', v_assinante, 'contratacao', '{}', 'pix', 1, 100, 'confirmado', 'teste-exc-1', now()) returning id into v_pago;
  insert into public.pagamentos (codigo, assinante_id, operacao, condicoes, metodo, parcelas, valor_centavos, situacao, chave_idempotencia)
  values ('TESTE-EXC-2', v_assinante, 'contratacao', '{}', 'pix', 1, 100, 'aguardando', 'teste-exc-2');
  insert into public.dados_pessoais (titular_id, colecao, registro_id, dados, versao) values (v_id, 'diario', 'r1', '{}', 1);
  insert into public.dados_administrativos (modulo, colecao, registro_id, dados) values
    ('crm', 'observacoes', 'teste-exc', jsonb_build_object('assinanteId', v_assinante)),
    ('governanca', 'operacoes', 'teste-exc', jsonb_build_object('alvo', jsonb_build_object('id', v_assinante, 'rotulo', 'Pessoa Fictícia')));
  insert into public.eventos_auditoria (categoria, acao, alvo_usuario_id, resultado, dados) values ('governanca', 'teste_exclusao', v_id, 'sucesso', '{}') returning id into v_auditoria;

  v_retorno := public.excluir_conta(v_id);

  assert (v_retorno->>'pagamentos_mantidos')::int = 1, 'deveria manter um pagamento';
  assert not exists (select 1 from auth.users where id = v_id), 'login continua';
  assert not exists (select 1 from public.usuarios where id = v_id), 'usuário continua';
  assert not exists (select 1 from public.assinantes where id = v_assinante), 'assinante continua';
  assert not exists (select 1 from public.assinaturas where assinante_id = v_assinante), 'assinatura continua';
  assert not exists (select 1 from public.dados_pessoais where titular_id = v_id), 'diário continua';
  assert not exists (select 1 from public.aceites_termos where usuario_id = v_id), 'aceites continuam';
  assert not exists (select 1 from public.pagamentos where codigo = 'TESTE-EXC-2'), 'cobrança não paga continua';
  assert exists (select 1 from public.pagamentos where id = v_pago and assinante_id is null), 'pagamento confirmado deveria ficar sem dono';
  assert not exists (select 1 from public.dados_administrativos where modulo = 'crm' and registro_id = 'teste-exc'), 'observação continua';
  assert (select dados->'alvo'->>'rotulo' from public.dados_administrativos where modulo = 'governanca' and registro_id = 'teste-exc') = 'Conta excluída', 'nome continua no histórico';
  assert exists (select 1 from public.eventos_auditoria where id = v_auditoria and alvo_usuario_id is null), 'auditoria deveria ficar sem vínculo';

  begin
    update public.eventos_auditoria set detalhe = 'adulterado' where id = v_auditoria;
    raise exception 'AUDITORIA_ALTERADA';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.excluir_conta((select id from public.usuarios where tipo = 'master' limit 1));
    raise exception 'MASTER_EXCLUIDO';
  exception when others then
    if sqlerrm <> 'CONTA_MASTER_PROTEGIDA' then raise; end if;
  end;
  raise notice 'excluir_conta: ok';
end;
$$;

rollback;
