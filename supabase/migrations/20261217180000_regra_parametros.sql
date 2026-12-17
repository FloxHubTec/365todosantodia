-- Parâmetros econômicos versionados da regra financeira: imposto da 365,
-- reserva para reembolso, tabela de tarifas do provedor e toggle da nota fiscal.
-- Cada venda guarda a versão da regra; nada é recalculado. Idempotente.

alter table public.regras_split_versoes
  add column if not exists parametros jsonb;
