-- Escrita do próprio perfil (foto, nome, e-mail e telefone).
-- Antes havia só leitura, então o PATCH do assinante recebia 403.
-- A permissão é estritamente para a conta titular, nunca para outra conta.
-- O número público e o vínculo com o usuário continuam imutáveis (RN-01.4).
-- Idempotente.

drop policy if exists assinantes_alteracao on public.assinantes;
create policy assinantes_alteracao on public.assinantes
  for update to authenticated
  using (usuario_id = auth.uid())
  with check (usuario_id = auth.uid());

drop policy if exists usuarios_alteracao on public.usuarios;
create policy usuarios_alteracao on public.usuarios
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

grant update on public.assinantes, public.usuarios to authenticated;

create or replace function public.impedir_mudanca_de_identidade()
returns trigger
language plpgsql
as $$
begin
  if new.numero_publico is distinct from old.numero_publico then
    raise exception 'O número de assinante é imutável.' using errcode = '42501';
  end if;
  if new.usuario_id is distinct from old.usuario_id then
    raise exception 'O vínculo da conta é imutável.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists assinantes_identidade_imutavel on public.assinantes;
create trigger assinantes_identidade_imutavel
  before update on public.assinantes
  for each row execute function public.impedir_mudanca_de_identidade();
