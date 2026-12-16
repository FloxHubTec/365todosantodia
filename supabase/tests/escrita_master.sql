-- Escrita administrativa do catálogo. Transação com rollback.
-- Prova que a escrita do navegador é recusada (mesmo para o Master) e que a
-- escrita privilegiada do servidor (service_role, aqui como postgres) funciona.

begin;

do $$
declare
  master uuid;
  recusado boolean := false;
begin
  select id into master from public.usuarios where email = 'master@365todosantodia.com.br';
  if master is null then
    raise exception 'conta Master nao encontrada';
  end if;

  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', master, 'role', 'authenticated')::text, true);
  begin
    insert into public.conteudos (id, titulo, tipo_midia)
    values ('dddd1111-1111-4111-8111-111111111111', 'Teste direto', 'texto');
  exception
    when insufficient_privilege or check_violation then
      recusado := true;
  end;
  perform set_config('role', 'postgres', true);
  if not recusado then
    raise exception 'o navegador conseguiu escrever direto no catalogo';
  end if;
end;
$$;

-- A escrita do servidor, com a chave de serviço, grava e pode ser lida.
insert into public.conteudos (id, titulo, tipo_midia)
values ('dddd1111-1111-4111-8111-111111111111', 'Teste pelo servidor', 'texto');

do $$
begin
  if not exists (select 1 from public.conteudos where id = 'dddd1111-1111-4111-8111-111111111111') then
    raise exception 'a escrita privilegiada nao gravou';
  end if;
end;
$$;

rollback;
