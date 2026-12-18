-- Manutenção da base pelo ADM Master.
--
-- `reiniciar_base` apaga tudo do esquema public e todas as contas do Auth, menos
-- a conta Master que a chamou. A linha do Master em public.usuarios e em
-- public.administradores é guardada antes e restaurada depois.
--
-- Roda com privilégio de quem criou a função (postgres), porque toca todas as
-- tabelas. Nunca é exposta ao navegador: só o servidor Next, com service_role,
-- pode executar. A função é transacional: se qualquer passo falhar, nada fica
-- apagado.
--
-- Limite conhecido: arquivos no Storage (bucket de mídias) não são removidos por
-- esta função. O reinício limpa o banco, não o armazenamento.

create or replace function public.reiniciar_base(p_master uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tabelas text;
  v_usuarios_antes integer;
  v_removidos integer;
begin
  -- Só uma conta realmente Master pode reiniciar a base.
  if not exists (select 1 from public.usuarios where id = p_master and tipo = 'master') then
    raise exception 'CONTA_MASTER_INVALIDA';
  end if;

  -- Guarda o essencial do Master antes de limpar.
  create temp table _manter_usuario on commit drop as
    select * from public.usuarios where id = p_master;
  create temp table _manter_admin on commit drop as
    select * from public.administradores where usuario_id = p_master;

  select count(*) into v_usuarios_antes from auth.users;

  select string_agg(format('%I.%I', schemaname, tablename), ', ')
    into v_tabelas
    from pg_tables
   where schemaname = 'public';

  if v_tabelas is null then
    raise exception 'NENHUMA_TABELA_ENCONTRADA';
  end if;

  execute 'truncate table ' || v_tabelas || ' restart identity cascade';

  insert into public.usuarios select * from _manter_usuario;
  insert into public.administradores select * from _manter_admin;

  -- O Auth é a fonte da autenticação: sem apagar estas contas, elas ainda entrariam.
  delete from auth.users where id <> p_master;
  get diagnostics v_removidos = row_count;

  return jsonb_build_object(
    'mantido', (select email from public.usuarios where id = p_master),
    'usuarios_antes', v_usuarios_antes,
    'usuarios_removidos', v_removidos
  );
end;
$$;

-- Exclusiva do servidor. O navegador nunca a chama.
revoke all on function public.reiniciar_base(uuid) from public, anon, authenticated;
grant execute on function public.reiniciar_base(uuid) to service_role;
