-- Auditoria imutável e sessões de suporte do ADM Master (PD-175, PD-176).
--
-- Regras (PERMISSOES seção 6, SEGURANCA_E_PRIVACIDADE):
-- 1. A Central de Logs e Auditoria é exclusiva do ADM Master.
-- 2. Início, acesso e encerramento da sessão de suporte são registrados.
-- 3. Evento de auditoria nunca é alterado nem apagado.
-- 4. A sessão de suporte tem motivo, escopo e prazo, e nada é gravado em nome da conta atendida.
-- Idempotente.

-- ---------------------------------------------------------------------------
-- Sessões de suporte
-- ---------------------------------------------------------------------------

create table if not exists public.sessoes_suporte (
  id uuid primary key default gen_random_uuid(),
  aberta_por uuid not null references public.usuarios (id) on delete restrict,
  alvo_usuario_id uuid not null references public.usuarios (id) on delete restrict,
  alvo_tipo text not null check (alvo_tipo in ('assinante', 'administrador')),
  motivo text not null check (char_length(btrim(motivo)) >= 10),
  chamado_id text,
  escopo text[] not null default array['visualizar'],
  iniciada_em timestamptz not null default now(),
  expira_em timestamptz not null,
  encerrada_em timestamptz
);

-- Prazo máximo de 4 horas, igual à regra do aplicativo (DURACAO_MAXIMA_HORAS).
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'sessoes_suporte_prazo') then
    alter table public.sessoes_suporte
      add constraint sessoes_suporte_prazo
      check (expira_em > iniciada_em and expira_em <= iniciada_em + interval '4 hours');
  end if;
end;
$$;

create index if not exists sessoes_suporte_aberta on public.sessoes_suporte (aberta_por, iniciada_em desc);
create index if not exists sessoes_suporte_alvo on public.sessoes_suporte (alvo_usuario_id, iniciada_em desc);

-- ---------------------------------------------------------------------------
-- Eventos de auditoria
-- ---------------------------------------------------------------------------

create table if not exists public.eventos_auditoria (
  id uuid primary key default gen_random_uuid(),
  ocorrido_em timestamptz not null default now(),
  categoria text not null,
  acao text not null,
  ator_usuario_id uuid references public.usuarios (id) on delete set null,
  ator_nome text,
  perfil text,
  alvo_usuario_id uuid references public.usuarios (id) on delete set null,
  sessao_suporte_id uuid references public.sessoes_suporte (id) on delete set null,
  resultado text not null default 'sucesso' check (resultado in ('sucesso', 'falha')),
  origem text,
  detalhe text,
  dados jsonb not null default '{}'::jsonb
);

create index if not exists eventos_auditoria_data on public.eventos_auditoria (ocorrido_em desc);
create index if not exists eventos_auditoria_ator on public.eventos_auditoria (ator_usuario_id, ocorrido_em desc);
create index if not exists eventos_auditoria_sessao on public.eventos_auditoria (sessao_suporte_id);
create index if not exists eventos_auditoria_categoria on public.eventos_auditoria (categoria, acao);

-- Imutável: nem o servidor altera ou apaga um evento.
create or replace function public.recusar_alteracao_de_auditoria()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Registros de auditoria são imutáveis.' using errcode = '42501';
end;
$$;

drop trigger if exists eventos_auditoria_imutavel on public.eventos_auditoria;
create trigger eventos_auditoria_imutavel
  before update or delete on public.eventos_auditoria
  for each row execute function public.recusar_alteracao_de_auditoria();

-- ---------------------------------------------------------------------------
-- Acesso
-- ---------------------------------------------------------------------------

alter table public.sessoes_suporte enable row level security;
alter table public.eventos_auditoria enable row level security;

drop policy if exists suporte_so_master on public.sessoes_suporte;
create policy suporte_so_master on public.sessoes_suporte
  for select to authenticated
  using (public.eh_master());

drop policy if exists auditoria_so_master on public.eventos_auditoria;
create policy auditoria_so_master on public.eventos_auditoria
  for select to authenticated
  using (public.eh_master());

-- Escrita só pelo servidor (service_role ignora RLS).
grant select on public.sessoes_suporte, public.eventos_auditoria to authenticated;
grant all on public.sessoes_suporte, public.eventos_auditoria to service_role;
