-- Período grátis de 3 dias. Idempotente e só acrescenta: nenhuma assinatura existente muda.

-- 1. Plano interno, fora de venda. É ele que marca quem está no período grátis.
insert into public.planos (id, nome, descricao, meses, preco_centavos, beneficios, ativo, ilustrativo, cobranca, metodos, parcelas_maximas, renovacao)
values ('30000000-0000-4000-8000-000000000000', 'Período grátis', '3 dias para conhecer o aplicativo, com uma seleção de áudios.', 1, 0, '[]'::jsonb, false, false, 'unica', '{}', 1, 'Não renova. Para continuar, a pessoa escolhe um plano.')
on conflict (id) do nothing;

-- 2. Leitura no banco: marcar um item para o grátis não o tira de quem paga, e quem está
--    no grátis só lê o que foi marcado para ele.
create or replace function public.pode_ler_conteudo(p_conteudo uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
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
        exists (select 1 from public.conteudo_planos p where p.conteudo_id = p_conteudo and p.plano_id = atual.plano_id)
        or (
          atual.plano_id <> '30000000-0000-4000-8000-000000000000'
          and not exists (
            select 1 from public.conteudo_planos p
            where p.conteudo_id = p_conteudo and p.plano_id <> '30000000-0000-4000-8000-000000000000'
          )
        )
      )
  );
$function$;
