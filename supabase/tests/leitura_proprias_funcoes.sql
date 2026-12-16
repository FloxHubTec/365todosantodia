-- Teste: a administradora Carla lê as próprias funções e permissões.
-- Transação com rollback: nada fica gravado.
begin;

do $$
declare
  carla uuid;
begin
  select id into carla from public.usuarios where email = 'carla.mendes@exemplo.invalid';
  if carla is null then
    raise exception 'conta de teste não encontrada';
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', carla, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);

  if not exists (select 1 from public.administrador_funcoes where administrador_id = public.meu_administrador_id()) then
    raise exception 'não leu o próprio vínculo de função';
  end if;

  if not exists (select 1 from public.funcoes where nome = 'Editorial') then
    raise exception 'não leu a própria função';
  end if;

  if not exists (
    select 1 from public.funcao_permissoes fp
    join public.permissoes p on p.id = fp.permissao_id
    where p.modulo = 'dashboard' and p.acao = 'visualizar'
  ) then
    raise exception 'não leu a permissão de dashboard';
  end if;

  -- Dados de outra pessoa continuam invisíveis.
  if exists (select 1 from public.funcoes where nome = 'Relacionamento') then
    raise exception 'leu função de outra pessoa';
  end if;
end;
$$;

rollback;
