-- Escrita de governança pelo ADM Master.
-- Antes havia só SELECT, então criar/editar administradores falhava com 42501.
-- O Master é identificado por public.usuarios.tipo = 'master'.
-- Nenhuma política permite que um administrador 365 altere governança.
-- Idempotente.

create or replace function public.eh_master()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.usuarios u
    where u.id = auth.uid()
      and u.situacao = 'ativo'
      and u.tipo = 'master'
  );
$$;

drop policy if exists dados_administrativos_escrita_master on public.dados_administrativos;
create policy dados_administrativos_escrita_master on public.dados_administrativos
  for insert to authenticated
  with check (public.eh_master());

drop policy if exists dados_administrativos_alteracao_master on public.dados_administrativos;
create policy dados_administrativos_alteracao_master on public.dados_administrativos
  for update to authenticated
  using (public.eh_master())
  with check (public.eh_master());

drop policy if exists dados_administrativos_exclusao_master on public.dados_administrativos;
create policy dados_administrativos_exclusao_master on public.dados_administrativos
  for delete to authenticated
  using (public.eh_master());

grant insert, update, delete on public.dados_administrativos to authenticated;

-- Tabelas estruturadas de governança: somente o Master escreve.
grant insert, update, delete on public.administradores, public.funcoes, public.permissoes,
  public.funcao_permissoes, public.administrador_funcoes,
  public.administrador_permissoes to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
    'administradores', 'funcoes', 'permissoes', 'funcao_permissoes',
    'administrador_funcoes', 'administrador_permissoes'
  ] loop
    execute format('drop policy if exists governanca_escrita_master on public.%I', t);
    execute format($p$
      create policy governanca_escrita_master on public.%I
        for all to authenticated
        using (public.eh_master())
        with check (public.eh_master())
    $p$, t);
  end loop;
end;
$$;
