-- Campos do split já previstos no MODELO_DE_DADOS e ausentes nas tabelas reais.
-- Só acrescenta colunas: nenhum valor histórico é recalculado. Idempotente.
-- O acesso continua restrito ao servidor (service_role); nada muda no navegador.

alter table public.beneficiarios
  add column if not exists razao_social text,
  add column if not exists cnpj text,
  add column if not exists responsavel_legal text,
  add column if not exists contato_email text,
  add column if not exists contato_telefone text,
  add column if not exists conta_gateway text,
  add column if not exists status_cadastral text not null default 'em_preparacao',
  add column if not exists conta_destino jsonb,
  add column if not exists chave_pix text,
  add column if not exists administradores_financeiros jsonb not null default '[]'::jsonb,
  add column if not exists estruturas jsonb not null default '[]'::jsonb,
  add column if not exists atualizado_por text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'beneficiarios_status_cadastral_check') then
    alter table public.beneficiarios
      add constraint beneficiarios_status_cadastral_check
      check (status_cadastral in ('em_preparacao', 'ativo', 'suspenso'));
  end if;
end;
$$;

alter table public.regras_split_versoes
  add column if not exists observacao text not null default '',
  add column if not exists tarifas jsonb,
  add column if not exists criada_por text;

alter table public.saques
  add column if not exists codigo text,
  add column if not exists conta_destino_id text,
  add column if not exists conta_destino_descricao text,
  add column if not exists concluido_em timestamptz,
  add column if not exists historico jsonb not null default '[]'::jsonb;
