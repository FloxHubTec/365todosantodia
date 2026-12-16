-- Teste da caixa de sincronização. Transação com rollback: nada fica gravado.
-- Verifica que a fila é isolada por titular e que ninguém de fora lê.

begin;

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('aaaa1111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'sync-a@exemplo.test', crypt('x', gen_salt('bf')),
   now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('bbbb2222-2222-4222-8222-222222222222', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'sync-b@exemplo.test', crypt('x', gen_salt('bf')),
   now(), '{"provider":"email","providers":["email"]}', '{}', now(), now())
on conflict (id) do nothing;

insert into public.sincronizacao_operacoes (usuario_id, cliente_operacao_id, colecao, registro_id, tipo, versao, criada_em, dados)
values
  ('aaaa1111-1111-4111-8111-111111111111', 'diario:reg-1:2026-01-01', 'diario', 'reg-1', 'salvar', 1, now(), '{"texto":"privado"}'),
  ('bbbb2222-2222-4222-8222-222222222222', 'diario:reg-2:2026-01-01', 'diario', 'reg-2', 'salvar', 1, now(), '{"texto":"outro"}');

-- Duplicata da mesma operação é recusada pela chave única.
do $$
begin
  begin
    insert into public.sincronizacao_operacoes (usuario_id, cliente_operacao_id, colecao, registro_id, tipo, versao, criada_em)
    values ('aaaa1111-1111-4111-8111-111111111111', 'diario:reg-1:2026-01-01', 'diario', 'reg-1', 'salvar', 2, now());
    raise exception 'aceitou operação duplicada';
  exception when unique_violation then
    null;
  end;
end;
$$;

-- Titular A lê só a própria operação.
set local request.jwt.claims = '{"sub":"aaaa1111-1111-4111-8111-111111111111","role":"authenticated"}';
set local role authenticated;

do $$
declare
  total integer;
begin
  select count(*) into total from public.sincronizacao_operacoes;
  if total <> 1 then
    raise exception 'titular A viu % operações, esperava 1', total;
  end if;

  if exists (select 1 from public.sincronizacao_operacoes where registro_id = 'reg-2') then
    raise exception 'titular A viu operação de B';
  end if;
end;
$$;

reset role;

-- Nenhuma leitura por anônimo.
set local request.jwt.claims = '{"role":"anon"}';
set local role anon;

do $$
begin
  begin
    perform 1 from public.sincronizacao_operacoes limit 1;
    raise exception 'anon leu a fila de sincronização';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

reset role;
rollback;
