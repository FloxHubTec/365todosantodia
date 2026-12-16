-- Valida a autorização efetiva dos perfis existentes, sem senhas.
-- Assume a identidade de cada conta (claims do JWT) e confere o que a mesma
-- função tem_permissao devolve. Transação com rollback: nada fica gravado.
begin;

do $$
declare
  v_master uuid;
  v_carla uuid;
  v_relacionamento uuid;
  v_assinante uuid;
  v_assinante_usuario uuid;
  v_assinaturas integer;
begin
  select id into v_master from public.usuarios where tipo = 'master' limit 1;
  select id into v_carla from public.usuarios where email = 'carla.mendes@exemplo.invalid';
  select a.usuario_id into v_relacionamento
    from public.administradores a
    join public.administrador_funcoes af on af.administrador_id = a.id
    join public.funcoes f on f.id = af.funcao_id
   where f.nome = 'Relacionamento' limit 1;
  select a.id, a.usuario_id into v_assinante, v_assinante_usuario
    from public.assinantes a
   where not exists (select 1 from public.assinaturas s where s.assinante_id = a.id and s.situacao = 'ativa')
     and exists (select 1 from public.usuarios u where u.id = a.usuario_id and u.tipo = 'assinante')
   limit 1;

  if v_master is null or v_carla is null or v_relacionamento is null or v_assinante is null then
    raise exception 'faltam contas de teste: master %, carla %, relacionamento %, assinante %',
      v_master, v_carla, v_relacionamento, v_assinante;
  end if;

  select count(*) into v_assinaturas from public.assinaturas where assinante_id = v_assinante and situacao = 'ativa';
  if v_assinaturas <> 0 then raise exception 'o assinante escolhido tem assinatura ativa'; end if;

  -- MASTER: acesso integral aos módulos exclusivos.
  perform set_config('request.jwt.claims', json_build_object('sub', v_master, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  if not public.tem_permissao('governanca', 'gerenciar') then raise exception 'master sem governança'; end if;
  if not public.tem_permissao('split', 'gerenciar') then raise exception 'master sem split'; end if;
  if (select count(*) from public.funcoes) = 0 then raise exception 'master não leu funções'; end if;
  execute 'reset role';

  -- CARLA: Editorial lê e edita conteúdos, não vê assinantes.
  perform set_config('request.jwt.claims', json_build_object('sub', v_carla, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  if not public.tem_permissao('conteudos', 'editar') then raise exception 'carla sem editar conteúdos'; end if;
  if not public.tem_permissao('dashboard', 'visualizar') then raise exception 'carla sem dashboard'; end if;
  if public.tem_permissao('assinantes', 'visualizar') then raise exception 'carla não deveria ter assinantes'; end if;
  if public.tem_permissao('governanca', 'visualizar') then raise exception 'carla não deveria ter governança'; end if;
  execute 'reset role';

  -- RELACIONAMENTO: vê assinantes, CRM, automações e suporte; não edita conteúdos.
  perform set_config('request.jwt.claims', json_build_object('sub', v_relacionamento, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  if not public.tem_permissao('assinantes', 'visualizar') then raise exception 'relacionamento sem assinantes'; end if;
  if not public.tem_permissao('crm', 'visualizar') then raise exception 'relacionamento sem CRM'; end if;
  if public.tem_permissao('conteudos', 'editar') then raise exception 'relacionamento não deveria editar conteúdos'; end if;
  if public.tem_permissao('governanca', 'visualizar') then raise exception 'relacionamento não deveria ter governança'; end if;
  execute 'reset role';

  -- ASSINANTE SEM ASSINATURA: sem painéis, mas lê o catálogo publicado e só os próprios dados.
  perform set_config('request.jwt.claims', json_build_object('sub', v_assinante_usuario, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  if public.tem_permissao('assinantes', 'visualizar') then raise exception 'assinante não deveria ter assinantes'; end if;
  if public.tem_permissao('dashboard', 'visualizar') then raise exception 'assinante não deveria ter dashboard'; end if;
  if not exists (select 1 from public.conteudos) then raise exception 'assinante não leu o catálogo publicado'; end if;
  if exists (select 1 from public.dados_pessoais where titular_id <> v_assinante_usuario) then
    raise exception 'assinante leu dado pessoal de outra conta';
  end if;
  execute 'reset role';
end;
$$;

rollback;
