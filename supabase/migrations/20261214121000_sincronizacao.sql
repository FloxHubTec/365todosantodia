-- Caixa de entrada da fila de sincronização (Fase 2, Etapa 5).
--
-- Recebe as operações da fila local com idempotência por (usuario, operação)
-- e preserva as duas versões quando há conflito. Pode conter dados pessoais:
-- a RLS permite leitura só ao titular e nenhuma leitura administrativa.
-- Idempotente.

create table if not exists public.sincronizacao_operacoes (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  cliente_operacao_id text not null,
  colecao text not null,
  registro_id text not null,
  tipo text not null check (tipo in ('salvar', 'remover')),
  versao integer not null check (versao >= 0),
  criada_em timestamptz not null,
  recebida_em timestamptz not null default now(),
  dados jsonb,
  situacao text not null default 'recebida' check (situacao in ('recebida', 'aplicada', 'conflito', 'recusada')),
  conflito jsonb,
  unique (usuario_id, cliente_operacao_id)
);

create index if not exists sincronizacao_operacoes_registro
  on public.sincronizacao_operacoes (usuario_id, colecao, registro_id, versao desc);

alter table public.sincronizacao_operacoes enable row level security;

drop policy if exists sincronizacao_do_titular on public.sincronizacao_operacoes;
create policy sincronizacao_do_titular on public.sincronizacao_operacoes
  for select to authenticated
  using (usuario_id = auth.uid());

-- Escrita só pelo servidor (service_role).
grant select on public.sincronizacao_operacoes to authenticated;
grant all on public.sincronizacao_operacoes to service_role;
