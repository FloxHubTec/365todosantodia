-- Split versionado, beneficiários e saques (Fase 2, Etapa 7).
-- Regras financeiras nunca são recalculadas no histórico: cada venda guarda
-- a versão vigente no dia da contratação.
-- Valores em centavos inteiros. Acesso somente do servidor.
-- Idempotente.

create table if not exists public.beneficiarios (
  id uuid primary key default gen_random_uuid(),
  nome_fantasia text not null,
  wallet_id text not null unique,
  situacao text not null default 'ativo' check (situacao in ('ativo', 'suspenso')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.saques (
  id uuid primary key default gen_random_uuid(),
  beneficiario_id uuid not null references public.beneficiarios (id),
  id_externo text unique,
  valor_centavos integer not null check (valor_centavos >= 0),
  situacao text not null default 'solicitado',
  chave_idempotencia text not null unique,
  solicitado_por text not null,
  confirmado_por text not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists saques_beneficiario on public.saques (beneficiario_id, criado_em desc);

-- Versão da regra usada por cada venda, gravada no ato da contratação.
create table if not exists public.vendas_regra_split (
  id uuid primary key default gen_random_uuid(),
  pagamento_id uuid references public.pagamentos (id) on delete set null,
  regra_versao integer not null,
  meses integer not null check (meses > 0),
  valor_fixo_centavos integer not null check (valor_fixo_centavos >= 0),
  valor_liquido_centavos integer not null check (valor_liquido_centavos >= 0),
  remuneracao_centavos integer not null check (remuneracao_centavos >= 0),
  centavos_365 integer not null check (centavos_365 >= 0),
  registrada_em timestamptz not null default now()
);

alter table public.beneficiarios enable row level security;
alter table public.saques enable row level security;
alter table public.vendas_regra_split enable row level security;

grant all on public.beneficiarios, public.saques, public.vendas_regra_split to service_role;
