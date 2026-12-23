-- Exclusão definitiva de uma conta pelo ADM Master (tela Usuários).
--
-- Apaga o login e todos os dados da pessoa numa única transação: ou sai tudo, ou nada muda.
-- Ficam só os pagamentos confirmados, sem ligação com a pessoa, e a auditoria.

-- O pagamento confirmado sobrevive à pessoa, sem apontar para ninguém.
alter table public.pagamentos alter column assinante_id drop not null;
alter table public.pagamentos drop constraint pagamentos_assinante_id_fkey;
alter table public.pagamentos
  add constraint pagamentos_assinante_id_fkey foreign key (assinante_id) references public.assinantes (id) on delete set null;

-- A auditoria continua imutável. A única mudança aceita é a da própria chave estrangeira:
-- esvaziar o vínculo de uma conta apagada, com todo o resto do registro igual.
create or replace function public.recusar_alteracao_de_auditoria()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'UPDATE'
     and current_user not in ('anon', 'authenticated', 'service_role')
     and (new.ator_usuario_id is null or new.ator_usuario_id is not distinct from old.ator_usuario_id)
     and (new.alvo_usuario_id is null or new.alvo_usuario_id is not distinct from old.alvo_usuario_id)
     and (new.sessao_suporte_id is null or new.sessao_suporte_id is not distinct from old.sessao_suporte_id)
     and (to_jsonb(new) - array['ator_usuario_id', 'alvo_usuario_id', 'sessao_suporte_id'])
       = (to_jsonb(old) - array['ator_usuario_id', 'alvo_usuario_id', 'sessao_suporte_id']) then
    return new;
  end if;
  raise exception 'Registros de auditoria são imutáveis.' using errcode = '42501';
end;
$$;

create or replace function public.excluir_conta(p_usuario uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tipo text;
  v_email text;
  v_assinante uuid;
  v_administrador uuid;
  v_mantidos integer := 0;
begin
  select tipo, lower(email) into v_tipo, v_email from public.usuarios where id = p_usuario for update;
  if v_tipo is null then
    raise exception 'CONTA_INEXISTENTE';
  end if;
  if v_tipo = 'master' then
    raise exception 'CONTA_MASTER_PROTEGIDA';
  end if;
  select id into v_assinante from public.assinantes where usuario_id = p_usuario;
  select id into v_administrador from public.administradores where usuario_id = p_usuario;

  if v_assinante is not null then
    -- Cobrança que nunca foi paga não é registro fiscal.
    delete from public.pagamentos where assinante_id = v_assinante and confirmado_em is null;
    select count(*) into v_mantidos from public.pagamentos where assinante_id = v_assinante;
    delete from public.dados_administrativos
     where modulo in ('suporte', 'crm', 'acessos') and dados->>'assinanteId' = v_assinante::text;
  end if;

  delete from public.pedidos_site where email = v_email and pago_em is null;
  update public.pedidos_site
     set nome = 'Conta excluída', email = 'conta-excluida@exemplo.invalid', acesso_enviado_em = coalesce(acesso_enviado_em, now())
   where email = v_email;

  delete from public.dados_administrativos where registro_id = p_usuario::text;
  -- O histórico administrativo continua, sem o nome da pessoa.
  update public.dados_administrativos
     set dados = jsonb_set(dados, '{alvo,rotulo}', '"Conta excluída"')
   where colecao in ('operacoes', 'historico')
     and dados->'alvo'->>'id' in (p_usuario::text, v_assinante::text, v_administrador::text);

  update public.administradores set criado_por = null where criado_por = p_usuario;
  delete from public.sessoes_suporte where alvo_usuario_id = p_usuario or aberta_por = p_usuario;

  -- O login é a raiz: perfil, cadastro, diário, planner, avisos, assinatura e permissões
  -- caem em cascata.
  delete from auth.users where id = p_usuario;

  return jsonb_build_object('tipo', v_tipo, 'pagamentos_mantidos', v_mantidos);
end;
$$;

revoke all on function public.excluir_conta(uuid) from public, anon, authenticated;
grant execute on function public.excluir_conta(uuid) to service_role;
