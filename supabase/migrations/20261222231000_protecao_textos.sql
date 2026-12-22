-- Texto de conteúdo pago só para quem pode ler (revisão de segurança de 22/12/2026).
--
-- A leitura do catálogo é aberta para a vitrine, e a linha trazia junto o texto,
-- o roteiro e o checklist. Agora as linhas com texto só chegam à equipe e a quem
-- tem acesso vigente ao plano, com a mesma regra da tela (src/utils/acesso.ts).
-- Áudio, vídeo e PDF não mudam: o arquivo já é liberado pelo servidor.
-- Idempotente.

create or replace function public.pode_ler_conteudo(p_conteudo uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.usuarios u
    where u.id = (select auth.uid()) and u.situacao = 'ativo' and u.tipo in ('administrador', 'master')
  )
  or exists (
    select 1
    from public.usuarios u
    join public.assinantes s on s.usuario_id = u.id
    cross join lateral (
      select a.plano_id, a.situacao, a.vencimento
      from public.assinaturas a
      where a.assinante_id = s.id
      order by a.criado_em desc
      limit 1
    ) atual
    where u.id = (select auth.uid())
      and u.situacao = 'ativo'
      and (
        atual.situacao = 'em_atraso'
        or (atual.situacao in ('ativa', 'cancelada')
          and (atual.vencimento is null or atual.vencimento >= (now() at time zone 'America/Recife')::date))
      )
      and (
        not exists (select 1 from public.conteudo_planos p where p.conteudo_id = p_conteudo)
        or exists (select 1 from public.conteudo_planos p where p.conteudo_id = p_conteudo and p.plano_id = atual.plano_id)
      )
  );
$$;

revoke all on function public.pode_ler_conteudo(uuid) from public;
grant execute on function public.pode_ler_conteudo(uuid) to anon, authenticated, service_role;

drop policy if exists conteudos_leitura on public.conteudos;
create policy conteudos_leitura on public.conteudos
  for select to anon, authenticated
  using (
    (
      status_editorial = 'publicado'
      or (status_editorial = 'programado' and publicar_em is not null and publicar_em <= now())
      or public.tem_permissao('conteudos', 'visualizar')
    )
    and case
      when coalesce(cardinality(texto), 0) = 0
        and coalesce(roteiro, '[]'::jsonb) in ('[]'::jsonb, 'null'::jsonb)
        and coalesce(cardinality(checklist), 0) = 0 then true
      else public.pode_ler_conteudo(id)
    end
  );
