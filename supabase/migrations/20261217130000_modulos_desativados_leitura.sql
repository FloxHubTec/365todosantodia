-- Leitura da lista de módulos desligados (PD-168).
-- Qualquer conta autenticada precisa saber o que está desligado para o menu e as
-- rotas refletirem o interruptor. A lista não tem dado pessoal.
-- A escrita continua exclusiva do servidor, com a chave de serviço. Idempotente.

drop policy if exists dados_administrativos_modulos_leitura on public.dados_administrativos;
create policy dados_administrativos_modulos_leitura on public.dados_administrativos
  for select to authenticated
  using (modulo = 'governanca' and colecao = 'modulos_desativados');
