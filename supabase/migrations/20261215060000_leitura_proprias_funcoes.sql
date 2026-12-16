-- Cada administrador precisa ler as próprias funções e permissões.
-- Antes, funcoes/funcao_permissoes/permissoes só eram legíveis com o módulo de
-- governança, então a sessão de um administrador comum vinha vazia e nada era
-- liberado, nem o que a função dele concede.
-- Idempotente.

create or replace function public.meu_administrador_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select a.id
  from public.administradores a
  where a.usuario_id = auth.uid()
    and a.situacao = 'ativo'
  limit 1;
$$;

create or replace function public.minhas_funcoes()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select af.funcao_id
  from public.administrador_funcoes af
  where af.administrador_id = public.meu_administrador_id();
$$;

create or replace function public.minhas_permissoes()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select fp.permissao_id
  from public.funcao_permissoes fp
  where fp.funcao_id in (select public.minhas_funcoes());
$$;

grant execute on function public.meu_administrador_id() to authenticated;
grant execute on function public.minhas_funcoes() to authenticated;
grant execute on function public.minhas_permissoes() to authenticated;

drop policy if exists governanca_leitura on public.funcoes;
create policy governanca_leitura on public.funcoes
  for select to authenticated
  using (
    public.tem_permissao('governanca', 'visualizar')
    or id in (select public.minhas_funcoes())
  );

drop policy if exists governanca_leitura on public.funcao_permissoes;
create policy governanca_leitura on public.funcao_permissoes
  for select to authenticated
  using (
    public.tem_permissao('governanca', 'visualizar')
    or funcao_id in (select public.minhas_funcoes())
  );

drop policy if exists governanca_leitura on public.permissoes;
create policy governanca_leitura on public.permissoes
  for select to authenticated
  using (
    public.tem_permissao('governanca', 'visualizar')
    or id in (select public.minhas_permissoes())
  );

drop policy if exists governanca_leitura on public.administrador_funcoes;
create policy governanca_leitura on public.administrador_funcoes
  for select to authenticated
  using (
    public.tem_permissao('governanca', 'visualizar')
    or administrador_id = public.meu_administrador_id()
  );

drop policy if exists governanca_leitura on public.administrador_permissoes;
create policy governanca_leitura on public.administrador_permissoes
  for select to authenticated
  using (
    public.tem_permissao('governanca', 'visualizar')
    or administrador_id = public.meu_administrador_id()
  );
