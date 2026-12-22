-- Compra direta pela página de vendas, sem cadastro prévio.
-- O pedido guarda o mínimo até o Asaas confirmar o pagamento; só então nascem a
-- conta, o pagamento e a assinatura. Acesso só do servidor (service_role):
-- nenhuma leitura pelo navegador. CPF e cartão não são guardados. Idempotente.

create table if not exists public.pedidos_site (
  id uuid primary key default gen_random_uuid(),
  chave_navegador uuid not null unique,
  nome text not null check (char_length(nome) between 3 and 120),
  email text not null check (char_length(email) <= 254 and email = lower(email)),
  plano_id uuid not null references public.planos (id),
  metodo text not null check (metodo in ('pix', 'cartao')),
  parcelas integer not null default 1 check (parcelas >= 1),
  valor_centavos integer not null check (valor_centavos > 0),
  condicoes jsonb not null default '{}'::jsonb,
  situacao text not null default 'aguardando' check (situacao in ('aguardando', 'falhou', 'pago')),
  id_externo text unique,
  link text,
  origem_hash text not null,
  conferido_em timestamptz not null default 'epoch',
  acesso_enviado_em timestamptz,
  pago_em timestamptz,
  criado_em timestamptz not null default now()
);

create index if not exists pedidos_site_origem on public.pedidos_site (origem_hash, criado_em desc);
create index if not exists pedidos_site_email on public.pedidos_site (email, criado_em desc);
create index if not exists pedidos_site_cupom on public.pedidos_site ((condicoes ->> 'cupomCodigo'), criado_em desc) where situacao = 'aguardando';

alter table public.pedidos_site enable row level security;
revoke all on public.pedidos_site from anon, authenticated;
grant all on public.pedidos_site to service_role;

-- Quem não pagou tem os dados apagados depois de 30 dias.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      '365-limpar-pedidos-site',
      '20 6 * * *',
      $sql$delete from public.pedidos_site where situacao <> 'pago' and criado_em < now() - interval '30 days'$sql$
    );
  end if;
end;
$$;
