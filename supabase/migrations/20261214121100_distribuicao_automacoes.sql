-- Distribuição e automações no servidor (Fase 2, Etapa 5).
--
-- A decisão do áudio do dia continua nas regras puras da SPA (fonte única).
-- O servidor guarda o resultado de forma idempotente, mantém o histórico e
-- processa a fila de comunicações. Nada aqui lê diário, humor ou dados íntimos.
-- Idempotente.

create table if not exists public.distribuicoes_conteudo (
  id uuid primary key default gen_random_uuid(),
  assinante_id uuid not null references public.assinantes (id) on delete cascade,
  data date not null,
  espaco text not null check (espaco in ('audio_do_dia')),
  conteudo_id uuid references public.conteudos (id) on delete set null,
  regra text not null check (regra in ('data_especifica', 'calendario', 'sazonal', 'atemporal', 'sem_inedito')),
  origem text not null check (origem in ('acesso', 'processamento', 'semente')),
  configuracao_versao integer not null default 1,
  criada_em timestamptz not null default now(),
  unique (assinante_id, data, espaco)
);

create index if not exists distribuicoes_assinante on public.distribuicoes_conteudo (assinante_id, data desc);
create index if not exists distribuicoes_data on public.distribuicoes_conteudo (data, espaco);

create table if not exists public.execucoes_distribuicao (
  id uuid primary key,
  data date not null,
  espaco text not null,
  por text not null,
  configuracao_versao integer not null,
  elegiveis integer not null default 0,
  criadas integer not null default 0,
  sem_conteudo integer not null default 0,
  duplicidades_impedidas integer not null default 0,
  iniciada_em timestamptz not null default now()
);

create index if not exists execucoes_distribuicao_data on public.execucoes_distribuicao (data desc);

create table if not exists public.notificacoes (
  id uuid primary key,
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  titulo text not null,
  texto text not null,
  destino text,
  lida_em timestamptz,
  criada_em timestamptz not null default now()
);

create index if not exists notificacoes_usuario on public.notificacoes (usuario_id, criada_em desc);

create table if not exists public.execucoes_automacao (
  id uuid primary key default gen_random_uuid(),
  chave text not null,
  automacao_id uuid,
  automacao_versao integer not null default 1,
  automacao_nome text not null,
  destinatario_id uuid not null references public.usuarios (id) on delete cascade,
  canal text not null check (canal in ('app', 'email', 'whatsapp')),
  modelo_id uuid,
  evento jsonb not null,
  programada_para timestamptz not null,
  status text not null default 'programado',
  tentativas integer not null default 0,
  proxima_tentativa timestamptz,
  resultado text,
  motivo text,
  notificacao_id uuid references public.notificacoes (id) on delete set null,
  criada_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now(),
  unique (destinatario_id, chave)
);

create index if not exists execucoes_automacao_fila
  on public.execucoes_automacao (status, programada_para)
  where status in ('programado', 'pendente', 'em_processamento');

create table if not exists public.registros_consentimento (
  id uuid primary key default gen_random_uuid(),
  assinante_id uuid not null references public.assinantes (id) on delete cascade,
  categoria text not null,
  canal text not null check (canal in ('app', 'email', 'whatsapp')),
  ligado boolean not null,
  em timestamptz not null default now(),
  origem text not null check (origem in ('aplicativo', 'cadastro')),
  versao_texto text not null,
  unique (assinante_id, categoria, canal, versao_texto)
);

-- Row Level Security: nada de uso é lido por administração.
alter table public.distribuicoes_conteudo enable row level security;
alter table public.execucoes_distribuicao enable row level security;
alter table public.notificacoes enable row level security;
alter table public.execucoes_automacao enable row level security;
alter table public.registros_consentimento enable row level security;

drop policy if exists distribuicao_do_titular on public.distribuicoes_conteudo;
create policy distribuicao_do_titular on public.distribuicoes_conteudo
  for select to authenticated
  using (assinante_id in (select id from public.assinantes where usuario_id = auth.uid()));

drop policy if exists notificacoes_do_titular on public.notificacoes;
create policy notificacoes_do_titular on public.notificacoes
  for select to authenticated
  using (usuario_id = auth.uid());

drop policy if exists automacao_do_titular on public.execucoes_automacao;
create policy automacao_do_titular on public.execucoes_automacao
  for select to authenticated
  using (destinatario_id = auth.uid());

drop policy if exists consentimento_do_titular on public.registros_consentimento;
create policy consentimento_do_titular on public.registros_consentimento
  for select to authenticated
  using (assinante_id in (select id from public.assinantes where usuario_id = auth.uid()));

grant select on public.distribuicoes_conteudo, public.notificacoes,
  public.execucoes_automacao, public.registros_consentimento to authenticated;
grant all on public.distribuicoes_conteudo, public.execucoes_distribuicao,
  public.notificacoes, public.execucoes_automacao,
  public.registros_consentimento to service_role;
