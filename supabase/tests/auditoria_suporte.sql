-- Teste da auditoria e das sessões de suporte. Transação com rollback:
-- nada fica gravado. Falha com mensagem clara quando uma regra é violada.

begin;

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('88888888-8888-4888-8888-888888888888', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'master-teste@exemplo.test', crypt('x', gen_salt('bf')),
   now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('99999999-9999-4999-8999-999999999999', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'admin-teste@exemplo.test', crypt('x', gen_salt('bf')),
   now(), '{"provider":"email","providers":["email"]}', '{}', now(), now())
on conflict (id) do nothing;

update public.usuarios set tipo = 'master' where id = '88888888-8888-4888-8888-888888888888';

insert into public.sessoes_suporte (aberta_por, alvo_usuario_id, alvo_tipo, motivo, expira_em)
values (
  '88888888-8888-4888-8888-888888888888',
  '99999999-9999-4999-8999-999999999999',
  'administrador',
  'Conferir a tela de suporte',
  now() + interval '1 hour'
);

insert into public.eventos_auditoria (categoria, acao, ator_usuario_id, ator_nome)
values ('suporte', 'teste', '88888888-8888-4888-8888-888888888888', 'Master');

-- Administrador 365 não lê auditoria nem sessões de suporte.
set local request.jwt.claims = '{"sub":"99999999-9999-4999-8999-999999999999","role":"authenticated"}';
set local role authenticated;

do $$
begin
  if exists (select 1 from public.eventos_auditoria) then
    raise exception 'administrador leu a auditoria';
  end if;
  if exists (select 1 from public.sessoes_suporte) then
    raise exception 'administrador leu as sessões de suporte';
  end if;
end;
$$;

reset role;

-- ADM Master lê.
set local request.jwt.claims = '{"sub":"88888888-8888-4888-8888-888888888888","role":"authenticated"}';
set local role authenticated;

do $$
begin
  if not exists (select 1 from public.eventos_auditoria) then
    raise exception 'master não leu a auditoria';
  end if;
  if not exists (select 1 from public.sessoes_suporte) then
    raise exception 'master não leu as sessões de suporte';
  end if;
end;
$$;

reset role;

-- Imutabilidade.
do $$
begin
  begin
    update public.eventos_auditoria set detalhe = 'alterado';
    raise exception 'auditoria aceitou alteração';
  exception when insufficient_privilege then
    null;
  end;

  begin
    delete from public.eventos_auditoria;
    raise exception 'auditoria aceitou exclusão';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

-- Prazo acima de 4 horas é recusado.
do $$
begin
  begin
    insert into public.sessoes_suporte (aberta_por, alvo_usuario_id, alvo_tipo, motivo, expira_em)
    values (
      '88888888-8888-4888-8888-888888888888',
      '99999999-9999-4999-8999-999999999999',
      'administrador',
      'Prazo longo demais',
      now() + interval '5 hours'
    );
    raise exception 'aceitou prazo acima de 4 horas';
  exception when check_violation then
    null;
  end;
end;
$$;

rollback;
