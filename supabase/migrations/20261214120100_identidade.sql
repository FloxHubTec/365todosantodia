-- Identidade e acesso (MODELO_DE_DADOS, seção Identidade e acesso).
-- public.usuarios espelha auth.users: o Supabase Auth é a fonte da autenticação
-- e esta tabela guarda o perfil, o tipo de conta e a situação.
-- Idempotente.

create table if not exists public.usuarios (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  telefone text,
  tipo text not null default 'assinante' check (tipo in ('assinante', 'administrador', 'master')),
  situacao text not null default 'ativo' check (situacao in ('ativo', 'suspenso', 'arquivado')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create unique index if not exists usuarios_email_unico
  on public.usuarios (lower(email)) where email <> '';

drop trigger if exists usuarios_atualizado_em on public.usuarios;
create trigger usuarios_atualizado_em
  before update on public.usuarios
  for each row execute function public.marcar_atualizado_em();

-- Toda conta criada no Supabase Auth ganha a linha pública correspondente.
create or replace function public.ao_criar_usuario_auth()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.usuarios (id, email, tipo, situacao)
  values (new.id, coalesce(new.email, ''), 'assinante', 'ativo')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.ao_criar_usuario_auth();

-- Número público do assinante, aleatório, único e nunca reutilizado (RN-01.4).
create or replace function public.gerar_numero_publico()
returns text
language plpgsql
volatile
as $$
declare
  candidato text;
begin
  loop
    candidato := '365-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    exit when not exists (select 1 from public.assinantes where numero_publico = candidato);
  end loop;
  return candidato;
end;
$$;

create table if not exists public.assinantes (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null unique references public.usuarios (id) on delete cascade,
  numero_publico text not null unique,
  nome text not null,
  foto_url text,
  data_ingresso date not null default current_date,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

alter table public.assinantes
  alter column numero_publico set default public.gerar_numero_publico();

drop trigger if exists assinantes_atualizado_em on public.assinantes;
create trigger assinantes_atualizado_em
  before update on public.assinantes
  for each row execute function public.marcar_atualizado_em();

create table if not exists public.perfis_preferencias (
  usuario_id uuid primary key references public.usuarios (id) on delete cascade,
  tamanho_texto text not null default 'padrao',
  contraste text not null default 'padrao',
  reduzir_animacao boolean not null default false,
  tutorial_concluido boolean not null default false,
  consentimentos jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);

drop trigger if exists perfis_preferencias_atualizado_em on public.perfis_preferencias;
create trigger perfis_preferencias_atualizado_em
  before update on public.perfis_preferencias
  for each row execute function public.marcar_atualizado_em();

create table if not exists public.aceites_termos (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  documento text not null,
  versao text not null,
  aceito_em timestamptz not null default now(),
  unique (usuario_id, documento, versao)
);

create table if not exists public.dispositivos (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  descricao text not null,
  ultimo_acesso timestamptz,
  autorizado boolean not null default true,
  criado_em timestamptz not null default now()
);

create index if not exists dispositivos_usuario on public.dispositivos (usuario_id);

create table if not exists public.funcoes (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  descricao text,
  ativa boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

drop trigger if exists funcoes_atualizado_em on public.funcoes;
create trigger funcoes_atualizado_em
  before update on public.funcoes
  for each row execute function public.marcar_atualizado_em();

create table if not exists public.permissoes (
  id uuid primary key default gen_random_uuid(),
  modulo text not null,
  acao text not null,
  escopo text not null default 'proprio',
  unique (modulo, acao, escopo)
);

create table if not exists public.administradores (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null unique references public.usuarios (id) on delete cascade,
  situacao text not null default 'ativo' check (situacao in ('ativo', 'suspenso', 'arquivado')),
  criado_por uuid references public.usuarios (id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

drop trigger if exists administradores_atualizado_em on public.administradores;
create trigger administradores_atualizado_em
  before update on public.administradores
  for each row execute function public.marcar_atualizado_em();

create table if not exists public.funcao_permissoes (
  funcao_id uuid not null references public.funcoes (id) on delete cascade,
  permissao_id uuid not null references public.permissoes (id) on delete cascade,
  primary key (funcao_id, permissao_id)
);

create table if not exists public.administrador_funcoes (
  administrador_id uuid not null references public.administradores (id) on delete cascade,
  funcao_id uuid not null references public.funcoes (id) on delete cascade,
  primary key (administrador_id, funcao_id)
);

-- Concessões e negações individuais. A negação sempre vence (PERMISSOES seção 2).
create table if not exists public.administrador_permissoes (
  administrador_id uuid not null references public.administradores (id) on delete cascade,
  permissao_id uuid not null references public.permissoes (id) on delete cascade,
  tipo text not null check (tipo in ('concessao', 'negacao')),
  motivo text,
  criado_em timestamptz not null default now(),
  primary key (administrador_id, permissao_id)
);
