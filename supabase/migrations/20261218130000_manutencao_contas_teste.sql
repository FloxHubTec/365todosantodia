-- Contas de teste: consulta e bloqueio.
--
-- A exclusão de usuários que têm auditoria é recusada pelo gatilho imutável de
-- eventos_auditoria. A limpeza segura é banir a conta no Auth e suspender o
-- perfil, que é o que já foi feito na produção em 16/12/2026. Nunca toca a conta
-- Master. Só o servidor Next (service_role) executa estas funções.

create or replace function public.contas_de_teste()
returns table (id uuid, email text, perfil text, bloqueada boolean)
language sql
security definer
set search_path = public
stable
as $$
  select u.id, u.email::text, us.situacao::text,
         (u.banned_until is not null and u.banned_until > now())
    from auth.users u
    left join public.usuarios us on us.id = u.id
   where lower(u.email) like '%@exemplo.test'
     and u.id not in (select id from public.usuarios where tipo = 'master')
   order by u.email;
$$;

create or replace function public.bloquear_contas_de_teste()
returns table (email text)
language sql
security definer
set search_path = public
as $$
  with alvo as (
    select u.id
      from auth.users u
     where lower(u.email) like '%@exemplo.test'
       and u.id not in (select id from public.usuarios where tipo = 'master')
  ), banidas as (
    update auth.users set banned_until = now() + interval '100 years'
     where id in (select id from alvo)
     returning id, email
  ), suspensas as (
    update public.usuarios set situacao = 'suspenso'
     where id in (select id from alvo)
     returning id
  )
  select b.email::text from banidas b order by b.email;
$$;

revoke all on function public.contas_de_teste() from public, anon, authenticated;
grant execute on function public.contas_de_teste() to service_role;
revoke all on function public.bloquear_contas_de_teste() from public, anon, authenticated;
grant execute on function public.bloquear_contas_de_teste() to service_role;
