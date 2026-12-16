-- O assinante lê os próprios chamados de suporte (PD-186).
-- A escrita continua sem política para o navegador: passa pelo servidor, que
-- confere identidade e permissão e grava com service_role.
-- Nenhuma coleção fora de suporte/chamados é exposta. Idempotente.

drop policy if exists dados_administrativos_suporte_do_proprio on public.dados_administrativos;
create policy dados_administrativos_suporte_do_proprio on public.dados_administrativos
  for select to authenticated
  using (
    modulo = 'suporte'
    and colecao = 'chamados'
    and exists (
      select 1
      from public.assinantes a
      where a.usuario_id = auth.uid()
        and a.id::text = dados->>'assinanteId'
    )
  );
