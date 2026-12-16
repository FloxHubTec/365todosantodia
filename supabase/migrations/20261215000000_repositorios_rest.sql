-- Tabelas genéricas para os repositórios restantes da Fase 2.
--
-- dados_pessoais: uma linha por (titular, coleção, registro), no mesmo molde
-- do armazenamento local da Fase 1. Só o titular lê e grava.
-- dados_administrativos: registros de gestão por módulo, com leitura limitada
-- à permissão efetiva do módulo. Nenhuma das duas guarda texto de diário em
-- dados administrativos.
-- Idempotente.

create table if not exists public.dados_pessoais (
  id uuid primary key default gen_random_uuid(),
  titular_id uuid not null references public.usuarios (id) on delete cascade,
  colecao text not null,
  registro_id text not null,
  dados jsonb not null default '{}'::jsonb,
  versao integer not null default 1,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (titular_id, colecao, registro_id)
);

create index if not exists dados_pessoais_titular on public.dados_pessoais (titular_id, colecao);

create table if not exists public.dados_administrativos (
  id uuid primary key default gen_random_uuid(),
  modulo text not null,
  colecao text not null,
  registro_id text not null,
  dados jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (modulo, colecao, registro_id)
);

create index if not exists dados_administrativos_modulo on public.dados_administrativos (modulo, colecao);

alter table public.dados_pessoais enable row level security;
alter table public.dados_administrativos enable row level security;

drop policy if exists dados_pessoais_do_titular on public.dados_pessoais;
create policy dados_pessoais_do_titular on public.dados_pessoais
  for all to authenticated
  using (titular_id = auth.uid())
  with check (titular_id = auth.uid());

drop policy if exists dados_administrativos_por_permissao on public.dados_administrativos;
create policy dados_administrativos_por_permissao on public.dados_administrativos
  for select to authenticated
  using (public.tem_permissao(modulo, 'visualizar'));

grant select, insert, update, delete on public.dados_pessoais to authenticated;
grant select on public.dados_administrativos to authenticated;
grant all on public.dados_pessoais, public.dados_administrativos to service_role;
