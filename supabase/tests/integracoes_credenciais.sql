-- Teste do cofre de credenciais: o navegador não lê nem grava.
-- Transação com rollback: nada fica no banco.
--
-- Execução sem Docker: enviar o arquivo inteiro pela API de gerenciamento.

begin;

insert into public.integracoes_credenciais (servico, campo, valor_cifrado, iv, tag, chave_id, dica)
values ('asaas', 'api_key', 'cifrado-de-teste', 'iv-de-teste', 'tag-de-teste', 'v1', '1234');

-- Usuário autenticado comum: nenhuma linha visível e nenhuma gravação aceita.
set local request.jwt.claims = '{"role":"authenticated","sub":"11111111-1111-4111-8111-111111111111"}';
set local role authenticated;

do $$
declare
  total integer;
begin
  select count(*) into total from public.integracoes_credenciais;
  if total <> 0 then
    raise exception 'authenticated viu % credenciais, esperava 0', total;
  end if;

  begin
    insert into public.integracoes_credenciais (servico, campo, valor_cifrado, iv, tag)
    values ('asaas', 'webhook_token', 'x', 'x', 'x');
    raise exception 'authenticated conseguiu gravar uma credencial';
  exception when insufficient_privilege or check_violation then
    null;
  end;
end;
$$;

reset role;

-- Servidor (service_role): alcança a tabela.
set local role service_role;

do $$
declare
  total integer;
begin
  select count(*) into total from public.integracoes_credenciais;
  if total <> 1 then
    raise exception 'service_role viu % credenciais, esperava 1', total;
  end if;
end;
$$;

reset role;

rollback;
