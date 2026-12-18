-- Desempenho das leituras administrativas (Fase 2).
--
-- A RLS chama eh_master(), eh_administrador() e tem_permissao() em cada leitura
-- feita pelo navegador. Essas funções juntam administradores, funções, permissões
-- e vínculos por colunas que não tinham índice: cada linha avaliada refazia as
-- mesmas varreduras. Os índices abaixo cobrem exatamente esses filtros.
--
-- Nas funções, auth.uid() fica dentro de uma subconsulta, como o Supabase
-- recomenda: o valor é resolvido uma vez por consulta em vez de a cada linha.
-- Nada muda no resultado, só o custo.
-- Idempotente.

create index if not exists administradores_usuario on public.administradores (usuario_id);
create index if not exists administradores_usuario_ativo on public.administradores (usuario_id) where situacao = 'ativo';
create index if not exists administrador_funcoes_administrador on public.administrador_funcoes (administrador_id);
create index if not exists administrador_permissoes_administrador on public.administrador_permissoes (administrador_id, tipo);
create index if not exists funcao_permissoes_funcao on public.funcao_permissoes (funcao_id);
create index if not exists permissoes_modulo_acao on public.permissoes (modulo, acao);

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
    where u.id = (select auth.uid())
      and u.situacao = 'ativo'
      and u.tipo = 'master'
  );
$$;

create or replace function public.eh_administrador()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.administradores a
    join public.usuarios u on u.id = a.usuario_id
    where a.usuario_id = (select auth.uid())
      and a.situacao = 'ativo'
      and u.situacao = 'ativo'
  );
$$;

create or replace function public.tem_permissao(
  p_modulo text,
  p_acao text,
  p_escopo text default null
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    exists (
      select 1
      from public.usuarios u
      where u.id = (select auth.uid())
        and u.situacao = 'ativo'
        and u.tipo = 'master'
    )
    or exists (
      select 1
      from public.administradores a
      join public.usuarios u on u.id = a.usuario_id
      where a.usuario_id = (select auth.uid())
        and a.situacao = 'ativo'
        and u.situacao = 'ativo'
        and not exists (
          select 1
          from public.administrador_permissoes ap
          join public.permissoes p on p.id = ap.permissao_id
          where ap.administrador_id = a.id
            and ap.tipo = 'negacao'
            and p.modulo = p_modulo
            and p.acao = p_acao
            and (p_escopo is null or p.escopo = p_escopo)
        )
        and (
          exists (
            select 1
            from public.administrador_permissoes ap
            join public.permissoes p on p.id = ap.permissao_id
            where ap.administrador_id = a.id
              and ap.tipo = 'concessao'
              and p.modulo = p_modulo
              and p.acao = p_acao
              and (p_escopo is null or p.escopo = p_escopo)
          )
          or exists (
            select 1
            from public.administrador_funcoes af
            join public.funcao_permissoes fp on fp.funcao_id = af.funcao_id
            join public.permissoes p on p.id = fp.permissao_id
            where af.administrador_id = a.id
              and p.modulo = p_modulo
              and p.acao = p_acao
              and (p_escopo is null or p.escopo = p_escopo)
          )
        )
    );
$$;

analyze public.usuarios;
analyze public.administradores;
analyze public.administrador_funcoes;
analyze public.administrador_permissoes;
analyze public.funcao_permissoes;
analyze public.permissoes;
