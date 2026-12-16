-- Correção de privilégios: o visitante não autenticado também lê o catálogo.
--
-- As tabelas de vínculo (categorias secundárias, planos, materiais, etapas)
-- tinham política só para `authenticated`. As telas públicas usam o mesmo
-- repositório antes da entrada, então o anon precisa da mesma leitura, sempre
-- limitada pela visibilidade do item pai pela RLS.
-- Idempotente.

grant select on
  public.conteudo_categorias_secundarias,
  public.conteudo_planos,
  public.conteudo_materiais,
  public.etapa_conteudos,
  public.etapa_materiais,
  public.jornada_planos,
  public.etapa_planos,
  public.jornada_materiais
to anon;

drop policy if exists conteudo_categorias_leitura on public.conteudo_categorias_secundarias;
create policy conteudo_categorias_leitura on public.conteudo_categorias_secundarias
  for select to anon, authenticated
  using (exists (select 1 from public.conteudos c where c.id = conteudo_id));

drop policy if exists conteudo_planos_leitura on public.conteudo_planos;
create policy conteudo_planos_leitura on public.conteudo_planos
  for select to anon, authenticated
  using (exists (select 1 from public.conteudos c where c.id = conteudo_id));

drop policy if exists conteudo_materiais_leitura on public.conteudo_materiais;
create policy conteudo_materiais_leitura on public.conteudo_materiais
  for select to anon, authenticated
  using (exists (select 1 from public.conteudos c where c.id = conteudo_id));

drop policy if exists etapa_conteudos_leitura on public.etapa_conteudos;
create policy etapa_conteudos_leitura on public.etapa_conteudos
  for select to anon, authenticated
  using (exists (select 1 from public.jornada_etapas e where e.id = etapa_id));

drop policy if exists etapa_materiais_leitura on public.etapa_materiais;
create policy etapa_materiais_leitura on public.etapa_materiais
  for select to anon, authenticated
  using (exists (select 1 from public.jornada_etapas e where e.id = etapa_id));

drop policy if exists jornada_planos_leitura on public.jornada_planos;
create policy jornada_planos_leitura on public.jornada_planos
  for select to anon, authenticated
  using (exists (select 1 from public.jornadas j where j.id = jornada_id));

drop policy if exists etapa_planos_leitura on public.etapa_planos;
create policy etapa_planos_leitura on public.etapa_planos
  for select to anon, authenticated
  using (exists (select 1 from public.jornada_etapas e where e.id = etapa_id));

drop policy if exists jornada_materiais_leitura on public.jornada_materiais;
create policy jornada_materiais_leitura on public.jornada_materiais
  for select to anon, authenticated
  using (exists (select 1 from public.jornadas j where j.id = jornada_id));
