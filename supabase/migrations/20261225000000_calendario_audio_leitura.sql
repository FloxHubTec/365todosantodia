-- Programação do áudio do dia legível por quem está autenticado.
-- O motor roda no aparelho do assinante e precisa saber qual áudio a equipe escolheu para a data.
-- O registro só tem data, espaço e id do conteúdo. A escrita continua exclusiva do servidor. Idempotente.

drop policy if exists dados_administrativos_calendario_audio_leitura on public.dados_administrativos;
create policy dados_administrativos_calendario_audio_leitura on public.dados_administrativos
  for select to authenticated
  using (modulo = 'editorial' and colecao = 'calendario_audio');
