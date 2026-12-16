-- Teste de RLS. Roda dentro de uma transação e termina com rollback:
-- nada fica gravado. Falha com uma mensagem clara quando uma regra é violada.
--
-- Execução (sem Docker, contra o projeto de teste):
--   enviar o arquivo inteiro pela API de gerenciamento do Supabase.
-- Em ambiente local com Docker: supabase test db.

begin;

-- Identidades de teste. A trigger de auth.users cria a linha em public.usuarios.
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('11111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pessoa-a@exemplo.test', crypt('x', gen_salt('bf')),
   now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('22222222-2222-4222-8222-222222222222', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pessoa-b@exemplo.test', crypt('x', gen_salt('bf')),
   now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('33333333-3333-4333-8333-333333333333', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'admin@exemplo.test', crypt('x', gen_salt('bf')),
   now(), '{"provider":"email","providers":["email"]}', '{}', now(), now())
on conflict (id) do nothing;

update public.usuarios set tipo = 'administrador'
where id = '33333333-3333-4333-8333-333333333333';

insert into public.administradores (id, usuario_id)
values ('44444444-4444-4444-8444-444444444444', '33333333-3333-4333-8333-333333333333');

insert into public.assinantes (id, usuario_id, numero_publico, nome)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '11111111-1111-4111-8111-111111111111', '365-TESTEA1', 'Pessoa A'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2', '22222222-2222-4222-8222-222222222222', '365-TESTEB1', 'Pessoa B');

insert into public.perfis_preferencias (usuario_id)
values ('11111111-1111-4111-8111-111111111111'), ('22222222-2222-4222-8222-222222222222');

insert into public.planos (id, nome, meses, preco_centavos)
values ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1', 'Plano de teste', 1, 1000);

insert into public.assinaturas (assinante_id, plano_id)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1');

insert into public.pagamentos (codigo, assinante_id, operacao, metodo, valor_centavos, chave_idempotencia)
values
  ('PG-A', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'contratacao', 'pix', 1000, 'idem-a'),
  ('PG-B', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2', 'contratacao', 'pix', 1000, 'idem-b');

insert into public.autores (id, nome)
values ('dddddddd-dddd-4ddd-8ddd-ddddddddddd1', 'Autor de teste');

insert into public.categorias (id, modulo, nome, slug)
values ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1', 'mente', 'Categoria de teste', 'categoria-de-teste');

insert into public.conteudos (id, titulo, tipo_midia, categoria_id, status_editorial)
values
  ('ffffffff-ffff-4fff-8fff-fffffffffff1', 'Publicado', 'texto', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1', 'publicado'),
  ('ffffffff-ffff-4fff-8fff-fffffffffff2', 'Rascunho', 'texto', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1', 'rascunho');

-- Anônimo: vê o catálogo publicado e não alcança dados de conta.
set local request.jwt.claims = '{"role":"anon"}';
set local role anon;

do $$
declare
  total integer;
begin
  select count(*) into total from public.conteudos;
  if total <> 1 then
    raise exception 'anon deveria ver 1 conteúdo, viu %', total;
  end if;

  if exists (select 1 from public.conteudos where titulo = 'Rascunho') then
    raise exception 'anon viu conteúdo em rascunho';
  end if;

  begin
    perform 1 from public.assinantes limit 1;
    raise exception 'anon conseguiu ler assinantes';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

reset role;

-- Pessoa A: só os próprios dados.
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}';
set local role authenticated;

do $$
declare
  total integer;
begin
  select count(*) into total from public.assinantes;
  if total <> 1 then
    raise exception 'pessoa A deveria ver 1 assinante, viu %', total;
  end if;

  if exists (select 1 from public.assinantes where nome = 'Pessoa B') then
    raise exception 'pessoa A viu o assinante de B';
  end if;

  select count(*) into total from public.pagamentos;
  if total <> 1 or exists (select 1 from public.pagamentos where codigo = 'PG-B') then
    raise exception 'pessoa A viu pagamento de outra pessoa';
  end if;

  select count(*) into total from public.perfis_preferencias;
  if total <> 1 then
    raise exception 'pessoa A deveria ver 1 preferência, viu %', total;
  end if;

  select count(*) into total from public.funcoes;
  if total <> 0 then
    raise exception 'pessoa A viu dados de governança';
  end if;

  begin
    insert into public.conteudos (titulo, tipo_midia) values ('Invasão', 'texto');
    raise exception 'pessoa A conseguiu escrever no catálogo';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

reset role;

-- Administrador sem permissão: não vê a base de assinantes.
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';
set local role authenticated;

do $$
declare
  total integer;
begin
  select count(*) into total from public.assinantes;
  if total <> 0 then
    raise exception 'administrador sem permissão viu % assinantes', total;
  end if;
end;
$$;

reset role;

-- Concede a função com a permissão de visualizar assinantes.
insert into public.permissoes (id, modulo, acao, escopo)
values ('66666666-6666-4666-8666-666666666666', 'assinantes', 'visualizar', 'todos');

insert into public.funcoes (id, nome)
values ('55555555-5555-4555-8555-555555555555', 'Relacionamento de teste');

insert into public.funcao_permissoes (funcao_id, permissao_id)
values ('55555555-5555-4555-8555-555555555555', '66666666-6666-4666-8666-666666666666');

insert into public.administrador_funcoes (administrador_id, funcao_id)
values ('44444444-4444-4444-8444-444444444444', '55555555-5555-4555-8555-555555555555');

set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';
set local role authenticated;

do $$
declare
  total integer;
begin
  select count(*) into total from public.assinantes;
  if total <> 2 then
    raise exception 'administrador autorizado deveria ver 2 assinantes, viu %', total;
  end if;

  select count(*) into total from public.funcoes;
  if total <> 0 then
    raise exception 'permissão de assinantes abriu governança';
  end if;
end;
$$;

reset role;

-- Negação individual vence a função.
insert into public.administrador_permissoes (administrador_id, permissao_id, tipo, motivo)
values ('44444444-4444-4444-8444-444444444444', '66666666-6666-4666-8666-666666666666', 'negacao', 'Teste');

set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';
set local role authenticated;

do $$
declare
  total integer;
begin
  select count(*) into total from public.assinantes;
  if total <> 0 then
    raise exception 'negação individual não venceu a função: % assinantes visíveis', total;
  end if;
end;
$$;

reset role;

-- Nada do teste fica no banco.
rollback;
