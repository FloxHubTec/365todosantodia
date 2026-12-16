-- Fundação do esquema da Fase 2.
-- Convenções (MODELO_DE_DADOS): nomes em português, snake_case, id UUID,
-- datas timestamptz em UTC e dinheiro em centavos inteiros.
-- Idempotente: pode ser reaplicada sem duplicar objetos.

-- Preenche atualizado_em antes de cada alteração.
create or replace function public.marcar_atualizado_em()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

comment on function public.marcar_atualizado_em() is
  'Trigger: mantém atualizado_em coerente com a última alteração da linha.';
