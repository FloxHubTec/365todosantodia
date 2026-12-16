-- Conta nova: ao criar o usuário no Supabase Auth, prepara o assinante.
--
-- O gatilho anterior só criava public.usuarios. Agora ele também:
-- 1. cria o assinante com o número público gerado no banco (RN-01.4);
-- 2. registra os aceites de termos e de ciência da privacidade, quando marcados;
-- 3. não cria assinante para conta administrativa (metadado tipo=administrador).
--
-- Nada é copiado do navegador sem conferência: os valores vêm dos metadados da
-- própria conta, gravados pelo Supabase Auth.

create or replace function public.ao_criar_usuario_auth()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tipo text := case
    when new.raw_user_meta_data->>'tipo' = 'administrador' then 'administrador'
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
