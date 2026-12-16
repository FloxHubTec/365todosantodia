-- Teste do gatilho de conta nova. Roda em transação com rollback: nada fica gravado.
-- Verifica o assinante, o número público e os dois aceites a partir dos metadados do Auth.

begin;

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values (
  '77777777-7777-4777-8777-777777777777',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'conta-nova@exemplo.test', crypt('x', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{"nome":"Pessoa Nova","telefone":"11999999999","aceitou_termos":true,"ciencia_privacidade":true,"versoes":{"termos_uso":"v1","politica_privacidade":"v1"}}',
  now(), now()
);

do $$
declare
  v_numero text;
begin
  select numero_publico into v_numero
  from public.assinantes
  where usuario_id = '77777777-7777-4777-8777-777777777777' and nome = 'Pessoa Nova';

  if v_numero is null then
    raise exception 'assinante não foi criado';
  end if;

  if v_numero !~ '^365-[A-Z0-9]{8}$' then
    raise exception 'número público fora do formato: %', v_numero;
  end if;

  if not exists (
    select 1 from public.aceites_termos
    where usuario_id = '77777777-7777-4777-8777-777777777777'
      and documento = 'termos_uso' and versao = 'v1'
  ) then
    raise exception 'aceite dos termos não foi registrado';
  end if;

  if not exists (
    select 1 from public.aceites_termos
    where usuario_id = '77777777-7777-4777-8777-777777777777'
      and documento = 'politica_privacidade' and versao = 'v1'
  ) then
    raise exception 'ciência da privacidade não foi registrada';
  end if;

  if exists (
    select 1 from public.assinantes
    where usuario_id = '77777777-7777-4777-8777-777777777777'
      and numero_publico = '365-XXXXXXXX'
  ) then
    raise exception 'número público não foi gerado';
  end if;
end;
$$;

rollback;
