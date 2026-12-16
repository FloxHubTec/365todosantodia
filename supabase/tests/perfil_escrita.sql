-- Teste da proteção da identidade do assinante. Transação com rollback.

begin;

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values (
  'cccc1111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'perfil-teste@exemplo.test', crypt('x', gen_salt('bf')),
  now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()
)
on conflict (id) do nothing;

insert into public.assinantes (usuario_id, numero_publico, nome)
values ('cccc1111-1111-4111-8111-111111111111', '365-TESTEP1', 'Pessoa Teste')
on conflict (usuario_id) do nothing;

-- A foto pode mudar.
update public.assinantes
  set foto_url = 'https://exemplo.test/foto.png'
  where usuario_id = 'cccc1111-1111-4111-8111-111111111111';

do $$
declare
  foto text;
begin
  select foto_url into foto from public.assinantes
    where usuario_id = 'cccc1111-1111-4111-8111-111111111111';
  if foto is null then
    raise exception 'a foto nao foi atualizada';
  end if;
end;
$$;

-- O numero publico nao pode mudar.
do $$
begin
  begin
    update public.assinantes
      set numero_publico = '365-OUTRO1'
      where usuario_id = 'cccc1111-1111-4111-8111-111111111111';
    raise exception 'o numero publico foi alterado';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

rollback;
