-- Proteção do perfil da conta (revisão de segurança de 22/12/2026).
--
-- 1) A própria conta podia alterar qualquer coluna da sua linha em
--    public.usuarios pela API do banco, inclusive o tipo e a situação.
--    O navegador só precisa gravar o último acesso; nome, e-mail e telefone
--    já passam pelo servidor.
-- 2) O cadastro aceitava o tipo "administrador" enviado por quem se cadastra
--    (raw_user_meta_data). Agora só vale o raw_app_meta_data, que apenas o
--    servidor consegue gravar.
-- 3) A função da fila do Asaas ficava executável por qualquer pessoa.
-- Idempotente.

revoke insert, update, delete, truncate on public.usuarios from anon, authenticated;
grant update (ultimo_acesso) on public.usuarios to authenticated;

revoke insert, update, delete, truncate on public.assinantes from anon, authenticated;

create or replace function public.impedir_mudanca_de_perfil()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- Segunda barreira, caso uma permissão ampla volte por engano.
  if current_user in ('anon', 'authenticated')
     and (new.tipo is distinct from old.tipo
       or new.situacao is distinct from old.situacao
       or new.id is distinct from old.id
       or new.email is distinct from old.email) then
    raise exception 'O perfil da conta só muda pelo servidor.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists usuarios_perfil_protegido on public.usuarios;
create trigger usuarios_perfil_protegido
  before update on public.usuarios
  for each row execute function public.impedir_mudanca_de_perfil();

revoke all on function public.reivindicar_evento_asaas() from public, anon, authenticated;
grant execute on function public.reivindicar_evento_asaas() to service_role;

create or replace function public.ao_criar_usuario_auth()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tipo text := case
    when new.raw_app_meta_data->>'tipo' = 'administrador' then 'administrador'
    else 'assinante'
  end;
  v_nome text := nullif(trim(new.raw_user_meta_data->>'nome'), '');
  v_telefone text := nullif(new.raw_user_meta_data->>'telefone', '');
  v_termos text := coalesce(new.raw_user_meta_data->'versoes'->>'termos_uso', 'fase2-0');
  v_privacidade text := coalesce(new.raw_user_meta_data->'versoes'->>'politica_privacidade', 'fase2-0');
begin
  insert into public.usuarios (id, email, telefone, tipo, situacao)
  values (new.id, coalesce(new.email, ''), v_telefone, v_tipo, 'ativo')
  on conflict (id) do nothing;

  if v_tipo = 'assinante' then
    insert into public.assinantes (usuario_id, nome)
    values (new.id, coalesce(v_nome, split_part(coalesce(new.email, ''), '@', 1), 'Assinante'))
    on conflict (usuario_id) do nothing;

    if coalesce((new.raw_user_meta_data->>'aceitou_termos')::boolean, false) then
      insert into public.aceites_termos (usuario_id, documento, versao)
      values (new.id, 'termos_uso', v_termos)
      on conflict (usuario_id, documento, versao) do nothing;
    end if;

    if coalesce((new.raw_user_meta_data->>'ciencia_privacidade')::boolean, false) then
      insert into public.aceites_termos (usuario_id, documento, versao)
      values (new.id, 'politica_privacidade', v_privacidade)
      on conflict (usuario_id, documento, versao) do nothing;
    end if;
  end if;

  return new;
end;
$$;
