-- Cofre de credenciais das integrações.
--
-- Os valores chegam aqui já cifrados pelo servidor Next (AES-256-GCM). O banco
-- nunca guarda texto puro e a chave mestra fica em variável de ambiente do
-- servidor, fora do banco e do repositório.
--
-- Nenhuma leitura pelo navegador: sem policy, nem anon nem authenticated
-- alcançam esta tabela. Só o service_role do servidor.
-- Idempotente.

create table if not exists public.integracoes_credenciais (
  servico text not null,
  campo text not null,
  valor_cifrado text not null,
  iv text not null,
  tag text not null,
  chave_id text not null default 'v1',
  dica text,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid references public.usuarios (id) on delete set null,
  primary key (servico, campo)
);

alter table public.integracoes_credenciais enable row level security;

revoke all on public.integracoes_credenciais from anon, authenticated;
grant all on public.integracoes_credenciais to service_role;
