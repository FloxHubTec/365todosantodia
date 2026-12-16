-- Complemento do catálogo: materiais de uma jornada e mensagens de acolhimento.
-- Necessário para os contratos ConteudosRepository (Jornada.materiais e obterMensagemDoDia).
-- Idempotente.

create table if not exists public.jornada_materiais (
  jornada_id uuid not null references public.jornadas (id) on delete cascade,
  material_id uuid not null references public.conteudos (id) on delete cascade,
  primary key (jornada_id, material_id)
);

create table if not exists public.mensagens_acolhimento (
  id uuid primary key default gen_random_uuid(),
  ordem integer not null unique,
  texto text not null check (char_length(texto) <= 280)
);

alter table public.jornada_materiais enable row level security;
alter table public.mensagens_acolhimento enable row level security;

drop policy if exists jornada_materiais_leitura on public.jornada_materiais;
create policy jornada_materiais_leitura on public.jornada_materiais
  for select to authenticated
  using (exists (select 1 from public.jornadas j where j.id = jornada_id));

drop policy if exists mensagens_leitura on public.mensagens_acolhimento;
create policy mensagens_leitura on public.mensagens_acolhimento
  for select to anon, authenticated
  using (true);

grant select on public.jornada_materiais to authenticated;
grant select on public.mensagens_acolhimento to anon, authenticated;
grant all on public.jornada_materiais, public.mensagens_acolhimento to service_role;
