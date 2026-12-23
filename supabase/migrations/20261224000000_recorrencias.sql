-- Cobrança mensal automática (Pix automático e cartão recorrente) da página de vendas.
-- Cada linha liga o pedido que a originou à autorização ou assinatura no provedor de pagamento.
-- Acesso só do servidor (service_role). Idempotente.

create table if not exists public.recorrencias (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null unique,
  assinante_id uuid references public.assinantes (id) on delete set null,
  metodo text not null check (metodo in ('pix', 'cartao')),
  valor_centavos integer not null check (valor_centavos > 0),
  condicoes jsonb not null default '{}'::jsonb,
  -- Pix automático: autorização dada pela pessoa no banco dela.
  autorizacao_externa text unique,
  -- Assinatura do provedor que gera as cobranças de cada mês.
  assinatura_externa text unique,
  -- Cliente no provedor: confirma de quem é o primeiro Pix.
  cliente_externo text,
  -- Identifica o primeiro pagamento do Pix automático.
  conciliacao text unique,
  primeira_cobranca text unique,
  situacao text not null default 'aguardando' check (situacao in ('aguardando', 'ativa', 'cancelando', 'cancelada', 'recusada')),
  conferida_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists recorrencias_assinante on public.recorrencias (assinante_id) where assinante_id is not null;

alter table public.recorrencias enable row level security;
revoke all on public.recorrencias from anon, authenticated;
grant all on public.recorrencias to service_role;

-- Autorização que nunca foi paga não precisa ficar guardada.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      '365-limpar-recorrencias',
      '25 6 * * *',
      $sql$delete from public.recorrencias where assinante_id is null and situacao in ('aguardando', 'recusada') and primeira_cobranca is null and criado_em < now() - interval '30 days'$sql$
    );
  end if;
end;
$$;
