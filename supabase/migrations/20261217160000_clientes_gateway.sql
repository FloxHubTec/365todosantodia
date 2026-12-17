-- Cliente de cada assinante no provedor de pagamento (ex.: customer do Asaas).
-- Uma linha por assinante e provedor. Acesso só do servidor (service_role):
-- nenhuma leitura pelo navegador. Idempotente.

create table if not exists public.clientes_gateway (
  assinante_id uuid not null references public.assinantes (id) on delete cascade,
  provedor text not null,
  id_externo text not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (assinante_id, provedor)
);

create index if not exists clientes_gateway_id_externo
  on public.clientes_gateway (provedor, id_externo);

drop trigger if exists clientes_gateway_atualizado_em on public.clientes_gateway;
create trigger clientes_gateway_atualizado_em
  before update on public.clientes_gateway
  for each row execute function public.marcar_atualizado_em();

alter table public.clientes_gateway enable row level security;

grant all on public.clientes_gateway to service_role;
