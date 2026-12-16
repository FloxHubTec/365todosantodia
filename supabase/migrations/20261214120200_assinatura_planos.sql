-- Assinatura, planos e pagamentos (MODELO_DE_DADOS, seção Assinatura).
-- Valores sempre em centavos inteiros. As condições da venda ficam congeladas
-- em jsonb e nunca são recalculadas (RN-11.3, RN-18).
-- Idempotente.

create table if not exists public.planos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  descricao text not null default '',
  meses integer not null check (meses > 0),
  preco_centavos integer not null check (preco_centavos >= 0),
  beneficios jsonb not null default '[]'::jsonb,
  ativo boolean not null default true,
  ilustrativo boolean not null default false,
  versao integer not null default 1 check (versao > 0),
  cobranca text not null default 'recorrente' check (cobranca in ('recorrente', 'unica')),
  metodos text[] not null default array['pix', 'cartao'],
  parcelas_maximas integer not null default 1 check (parcelas_maximas >= 1),
  renovacao text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (nome, versao)
);

drop trigger if exists planos_atualizado_em on public.planos;
create trigger planos_atualizado_em
  before update on public.planos
  for each row execute function public.marcar_atualizado_em();

create table if not exists public.assinaturas (
  id uuid primary key default gen_random_uuid(),
  assinante_id uuid not null references public.assinantes (id) on delete cascade,
  plano_id uuid not null references public.planos (id),
  situacao text not null default 'ativa',
  inicio date not null default current_date,
  vencimento date,
  recorrente boolean not null default true,
  cancelada_em timestamptz,
  reativada_em timestamptz,
  condicoes jsonb not null default '{}'::jsonb,
  mudanca_programada jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists assinaturas_assinante on public.assinaturas (assinante_id, situacao);
create index if not exists assinaturas_vencimento on public.assinaturas (vencimento);

drop trigger if exists assinaturas_atualizado_em on public.assinaturas;
create trigger assinaturas_atualizado_em
  before update on public.assinaturas
  for each row execute function public.marcar_atualizado_em();

create table if not exists public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  assinante_id uuid not null references public.assinantes (id),
  operacao text not null,
  condicoes jsonb not null default '{}'::jsonb,
  metodo text not null,
  parcelas integer not null default 1 check (parcelas >= 1),
  valor_centavos integer not null check (valor_centavos >= 0),
  situacao text not null default 'iniciado',
  cartao_final text,
  motivo_recusa text,
  reembolso jsonb,
  id_externo text unique,
  chave_idempotencia text not null unique,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  confirmado_em timestamptz,
  expira_em timestamptz
);

create index if not exists pagamentos_assinante on public.pagamentos (assinante_id, criado_em desc);
create index if not exists pagamentos_situacao on public.pagamentos (situacao);

drop trigger if exists pagamentos_atualizado_em on public.pagamentos;
create trigger pagamentos_atualizado_em
  before update on public.pagamentos
  for each row execute function public.marcar_atualizado_em();

create table if not exists public.historico_assinaturas (
  id uuid primary key default gen_random_uuid(),
  assinante_id uuid not null references public.assinantes (id) on delete cascade,
  tipo text not null,
  em timestamptz not null default now(),
  plano_de uuid references public.planos (id),
  plano_para uuid references public.planos (id),
  pagamento_id uuid references public.pagamentos (id) on delete set null,
  motivo text
);

create index if not exists historico_assinaturas_assinante on public.historico_assinaturas (assinante_id, em desc);

create table if not exists public.solicitacoes_exclusao (
  usuario_id uuid primary key references public.usuarios (id) on delete cascade,
  solicitada_em timestamptz not null default now(),
  situacao text not null default 'registrada'
);
