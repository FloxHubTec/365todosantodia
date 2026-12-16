-- Repara operações administrativas gravadas sem data.
-- O adaptador passou a preencher id e em; registros antigos recebem a data da linha.
update public.dados_administrativos
set dados = jsonb_set(dados, '{em}', to_jsonb(atualizado_em::text), true)
where modulo = 'governanca'
  and colecao = 'operacoes'
  and coalesce(dados ->> 'em', '') = '';
