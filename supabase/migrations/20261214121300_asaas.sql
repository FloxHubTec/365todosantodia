-- Asaas: eventos de webhook, cobranças externas, conciliação e regras de split.
-- Valores em centavos inteiros; a conversão para reais acontece só na chamada ao Asaas.
-- Nenhuma credencial entra no banco ou no repositório.
-- Idempotente.

create table if not exists public.asaas_eventos (
  id uuid primary key default gen_random_uuid(),
  asaas_event_id text not null unique,
  evento text not null,
  payload jsonb not null,
  status text not null default 'PENDING' check (status in ('PENDING', 'PROCESSING', 'DONE', 'IGNORED', 'FAILED')),
  recebido_em timestamptz not null default now(),
  processado_em timestamptz
);

create index if not exists asaas_eventos_fila
  on public.asaas_eventos (status, recebido_em)
  where status in ('PENDING', 'PROCESSING');

-- Reivindicação atômica (FOR UPDATE SKIP LOCKED), como recomenda o Asaas.
create or replace function public.reivindicar_evento_asaas()
returns setof public.asaas_eventos
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
    with escolhido as (
      select id
      from public.asaas_eventos
      where status = 'PENDING'
      order by recebido_em
      for update skip locked
      limit 1
    )
    update public.asaas_eventos e
      set status = 'PROCESSING'
      from escolhido
      where e.id = escolhido.id
      returning e.*;
end;
$$;

create table if not exists public.pagamentos_gateway (
  id uuid primary key default gen_random_uuid(),
  pagamento_id uuid references public.pagamentos (id) on delete set null,
  id_externo text not null unique,
  assinatura_gateway_id text,
  metodo text not null check (metodo in ('pix', 'cartao')),
  valor_centavos integer not null check (valor_centavos >= 0),
  situacao text not null,
  chave_idempotencia text not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (chave_idempotencia)
);

create index if not exists pagamentos_gateway_pagamento on public.pagamentos_gateway (pagamento_id);

create table if not exists public.conciliacao_registros (
  id uuid primary key default gen_random_uuid(),
  id_externo text not null,
  parcela integer not null default 1,
  valor_centavos integer not null,
  liquidacao_centavos integer,
  tarifa_centavos integer,
  situacao_externa text not null,
  divergencia text,
  conciliado_em timestamptz not null default now(),
  unique (id_externo, parcela)
);

create table if not exists public.regras_split_versoes (
  id uuid primary key default gen_random_uuid(),
  versao integer not null unique check (versao > 0),
  valor_fixo_centavos integer not null check (valor_fixo_centavos >= 0),
  responsavel_tarifa text not null,
  vigente_desde timestamptz not null,
  vigente_ate timestamptz,
  criada_em timestamptz not null default now()
);

alter table public.asaas_eventos enable row level security;
alter table public.pagamentos_gateway enable row level security;
alter table public.conciliacao_registros enable row level security;
alter table public.regras_split_versoes enable row level security;

-- Nenhuma leitura pelo navegador: dados financeiros protegidos ficam no servidor.
grant all on public.asaas_eventos, public.pagamentos_gateway,
  public.conciliacao_registros, public.regras_split_versoes to service_role;
grant execute on function public.reivindicar_evento_asaas() to service_role;
