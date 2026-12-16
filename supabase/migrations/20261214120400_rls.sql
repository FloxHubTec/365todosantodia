-- Row Level Security da Fase 2.
--
-- Princípios (PERMISSOES seções 2 e 4):
-- 1. O navegador só lê o que a política permite; escrita privilegiada passa pelo servidor.
-- 2. A negação individual sempre vence a função.
-- 3. Ninguém, nem o ADM Master, lê diário, humor, gratidão ou respostas de exercícios.
--    Essas tabelas, quando existirem, terão política somente do titular.
-- 4. Sem política para uma operação, ela é negada por padrão.
--
-- Idempotente: políticas são recriadas com o mesmo nome.

-- ---------------------------------------------------------------------------
-- Funções de autorização
-- ---------------------------------------------------------------------------

create or replace function public.eh_master()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.usuarios u
    where u.id = auth.uid()
      and u.situacao = 'ativo'
      and u.tipo = 'master'
  );
$$;

create or replace function public.eh_administrador()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.administradores a
    join public.usuarios u on u.id = a.usuario_id
    where a.usuario_id = auth.uid()
      and a.situacao = 'ativo'
      and u.situacao = 'ativo'
  );
$$;

-- Mesma resolução da Fase 1 (utils/permissoes.ts), agora no banco:
-- Master ativo tem tudo; administrador ativo tem o que a função concede,
-- mais concessões individuais, menos negações individuais.
create or replace function public.tem_permissao(
  p_modulo text,
  p_acao text,
  p_escopo text default null
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    exists (
      select 1
      from public.usuarios u
      where u.id = auth.uid()
        and u.situacao = 'ativo'
        and u.tipo = 'master'
    )
    or exists (
      select 1
      from public.administradores a
      join public.usuarios u on u.id = a.usuario_id
      where a.usuario_id = auth.uid()
        and a.situacao = 'ativo'
        and u.situacao = 'ativo'
        and not exists (
          select 1
          from public.administrador_permissoes ap
          join public.permissoes p on p.id = ap.permissao_id
          where ap.administrador_id = a.id
            and ap.tipo = 'negacao'
            and p.modulo = p_modulo
            and p.acao = p_acao
            and (p_escopo is null or p.escopo = p_escopo)
        )
        and (
          exists (
            select 1
            from public.administrador_permissoes ap
            join public.permissoes p on p.id = ap.permissao_id
            where ap.administrador_id = a.id
              and ap.tipo = 'concessao'
              and p.modulo = p_modulo
              and p.acao = p_acao
              and (p_escopo is null or p.escopo = p_escopo)
          )
          or exists (
            select 1
            from public.administrador_funcoes af
            join public.funcao_permissoes fp on fp.funcao_id = af.funcao_id
            join public.permissoes p on p.id = fp.permissao_id
            where af.administrador_id = a.id
              and p.modulo = p_modulo
              and p.acao = p_acao
              and (p_escopo is null or p.escopo = p_escopo)
          )
        )
    );
$$;

-- ---------------------------------------------------------------------------
-- RLS ligada em todas as tabelas
-- ---------------------------------------------------------------------------

alter table public.usuarios enable row level security;
alter table public.assinantes enable row level security;
alter table public.perfis_preferencias enable row level security;
alter table public.aceites_termos enable row level security;
alter table public.dispositivos enable row level security;
alter table public.funcoes enable row level security;
alter table public.permissoes enable row level security;
alter table public.administradores enable row level security;
alter table public.funcao_permissoes enable row level security;
alter table public.administrador_funcoes enable row level security;
alter table public.administrador_permissoes enable row level security;
alter table public.planos enable row level security;
alter table public.assinaturas enable row level security;
alter table public.pagamentos enable row level security;
alter table public.historico_assinaturas enable row level security;
alter table public.solicitacoes_exclusao enable row level security;
alter table public.autores enable row level security;
alter table public.categorias enable row level security;
alter table public.midias enable row level security;
alter table public.legendas enable row level security;
alter table public.conteudos enable row level security;
alter table public.conteudo_categorias_secundarias enable row level security;
alter table public.conteudo_planos enable row level security;
alter table public.conteudo_materiais enable row level security;
alter table public.jornadas enable row level security;
alter table public.jornada_modulos enable row level security;
alter table public.jornada_etapas enable row level security;
alter table public.etapa_conteudos enable row level security;
alter table public.etapa_materiais enable row level security;
alter table public.jornada_planos enable row level security;
alter table public.etapa_planos enable row level security;
alter table public.evangelhos enable row level security;
alter table public.areas_explorar enable row level security;
alter table public.vitrine_itens enable row level security;

-- ---------------------------------------------------------------------------
-- Privilégios mínimos por papel
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

-- Catálogo: leitura pública. Escrita só pelo servidor.
grant select on public.autores, public.categorias, public.midias, public.legendas,
  public.conteudos, public.jornadas, public.jornada_modulos, public.jornada_etapas,
  public.planos, public.evangelhos, public.areas_explorar, public.vitrine_itens
  to anon, authenticated;

grant select on public.conteudo_categorias_secundarias, public.conteudo_planos,
  public.conteudo_materiais, public.etapa_conteudos, public.etapa_materiais,
  public.jornada_planos, public.etapa_planos
  to authenticated;

-- Conta e uso pessoal: a pessoa autenticada lê o que é dela.
grant select on public.usuarios, public.assinantes, public.assinaturas,
  public.pagamentos, public.historico_assinaturas,
  public.solicitacoes_exclusao
  to authenticated;

grant select, insert, update, delete on public.perfis_preferencias to authenticated;
grant select, insert on public.aceites_termos to authenticated;
grant select, insert, update on public.dispositivos to authenticated;
grant select, insert, delete on public.solicitacoes_exclusao to authenticated;

-- Governança: só leitura pelo painel; escrita pelo servidor.
grant select on public.funcoes, public.permissoes, public.administradores,
  public.funcao_permissoes, public.administrador_funcoes,
  public.administrador_permissoes
  to authenticated;

grant all on all tables in schema public to service_role;

-- ---------------------------------------------------------------------------
-- Políticas de identidade
-- ---------------------------------------------------------------------------

drop policy if exists usuarios_leitura on public.usuarios;
create policy usuarios_leitura on public.usuarios
  for select to authenticated
  using (id = auth.uid() or public.tem_permissao('administradores', 'visualizar'));

drop policy if exists assinantes_leitura on public.assinantes;
create policy assinantes_leitura on public.assinantes
  for select to authenticated
  using (usuario_id = auth.uid() or public.tem_permissao('assinantes', 'visualizar'));

drop policy if exists preferencias_do_titular on public.perfis_preferencias;
create policy preferencias_do_titular on public.perfis_preferencias
  for all to authenticated
  using (usuario_id = auth.uid())
  with check (usuario_id = auth.uid());

drop policy if exists aceites_do_titular on public.aceites_termos;
create policy aceites_do_titular on public.aceites_termos
  for select to authenticated
  using (usuario_id = auth.uid());

drop policy if exists aceites_do_titular_insercao on public.aceites_termos;
create policy aceites_do_titular_insercao on public.aceites_termos
  for insert to authenticated
  with check (usuario_id = auth.uid());

drop policy if exists dispositivos_do_titular on public.dispositivos;
create policy dispositivos_do_titular on public.dispositivos
  for select to authenticated
  using (usuario_id = auth.uid());

drop policy if exists dispositivos_do_titular_insercao on public.dispositivos;
create policy dispositivos_do_titular_insercao on public.dispositivos
  for insert to authenticated
  with check (usuario_id = auth.uid());

drop policy if exists dispositivos_do_titular_alteracao on public.dispositivos;
create policy dispositivos_do_titular_alteracao on public.dispositivos
  for update to authenticated
  using (usuario_id = auth.uid())
  with check (usuario_id = auth.uid());

-- Governança: leitura para quem tem a permissão; Master passa por tem_permissao.
drop policy if exists governanca_leitura on public.funcoes;
create policy governanca_leitura on public.funcoes
  for select to authenticated
  using (public.tem_permissao('governanca', 'visualizar'));

drop policy if exists governanca_leitura on public.permissoes;
create policy governanca_leitura on public.permissoes
  for select to authenticated
  using (public.tem_permissao('governanca', 'visualizar'));

drop policy if exists governanca_leitura on public.administradores;
create policy governanca_leitura on public.administradores
  for select to authenticated
  using (usuario_id = auth.uid() or public.tem_permissao('governanca', 'visualizar'));

drop policy if exists governanca_leitura on public.funcao_permissoes;
create policy governanca_leitura on public.funcao_permissoes
  for select to authenticated
  using (public.tem_permissao('governanca', 'visualizar'));

drop policy if exists governanca_leitura on public.administrador_funcoes;
create policy governanca_leitura on public.administrador_funcoes
  for select to authenticated
  using (public.tem_permissao('governanca', 'visualizar'));

drop policy if exists governanca_leitura on public.administrador_permissoes;
create policy governanca_leitura on public.administrador_permissoes
  for select to authenticated
  using (public.tem_permissao('governanca', 'visualizar'));

-- ---------------------------------------------------------------------------
-- Políticas de assinatura e pagamentos
-- ---------------------------------------------------------------------------

drop policy if exists planos_leitura on public.planos;
create policy planos_leitura on public.planos
  for select to anon, authenticated
  using (true);

drop policy if exists assinaturas_leitura on public.assinaturas;
create policy assinaturas_leitura on public.assinaturas
  for select to authenticated
  using (
    assinante_id in (select id from public.assinantes where usuario_id = auth.uid())
    or public.tem_permissao('assinaturas', 'visualizar')
  );

drop policy if exists pagamentos_leitura on public.pagamentos;
create policy pagamentos_leitura on public.pagamentos
  for select to authenticated
  using (
    assinante_id in (select id from public.assinantes where usuario_id = auth.uid())
    or public.tem_permissao('financeiro', 'visualizar')
  );

drop policy if exists historico_assinaturas_leitura on public.historico_assinaturas;
create policy historico_assinaturas_leitura on public.historico_assinaturas
  for select to authenticated
  using (
    assinante_id in (select id from public.assinantes where usuario_id = auth.uid())
    or public.tem_permissao('assinaturas', 'visualizar')
  );

drop policy if exists exclusao_do_titular on public.solicitacoes_exclusao;
create policy exclusao_do_titular on public.solicitacoes_exclusao
  for select to authenticated
  using (usuario_id = auth.uid() or public.tem_permissao('privacidade', 'visualizar'));

drop policy if exists exclusao_do_titular_insercao on public.solicitacoes_exclusao;
create policy exclusao_do_titular_insercao on public.solicitacoes_exclusao
  for insert to authenticated
  with check (usuario_id = auth.uid());

drop policy if exists exclusao_do_titular_desistencia on public.solicitacoes_exclusao;
create policy exclusao_do_titular_desistencia on public.solicitacoes_exclusao
  for delete to authenticated
  using (usuario_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Políticas do catálogo
-- ---------------------------------------------------------------------------

drop policy if exists autores_leitura on public.autores;
create policy autores_leitura on public.autores
  for select to anon, authenticated
  using (true);

drop policy if exists categorias_leitura on public.categorias;
create policy categorias_leitura on public.categorias
  for select to anon, authenticated
  using (
    (ativa and not arquivada)
    or public.tem_permissao('conteudos', 'visualizar')
  );

drop policy if exists midias_leitura on public.midias;
create policy midias_leitura on public.midias
  for select to anon, authenticated
  using (true);

drop policy if exists legendas_leitura on public.legendas;
create policy legendas_leitura on public.legendas
  for select to anon, authenticated
  using (true);

-- Visível para todos: publicado, ou programado cuja data chegou.
-- Rascunho, despublicado e arquivado só para quem tem a permissão editorial.
drop policy if exists conteudos_leitura on public.conteudos;
create policy conteudos_leitura on public.conteudos
  for select to anon, authenticated
  using (
    status_editorial = 'publicado'
    or (status_editorial = 'programado' and publicar_em is not null and publicar_em <= now())
    or public.tem_permissao('conteudos', 'visualizar')
  );

drop policy if exists conteudo_categorias_leitura on public.conteudo_categorias_secundarias;
create policy conteudo_categorias_leitura on public.conteudo_categorias_secundarias
  for select to authenticated
  using (exists (select 1 from public.conteudos c where c.id = conteudo_id));

drop policy if exists conteudo_planos_leitura on public.conteudo_planos;
create policy conteudo_planos_leitura on public.conteudo_planos
  for select to authenticated
  using (exists (select 1 from public.conteudos c where c.id = conteudo_id));

drop policy if exists conteudo_materiais_leitura on public.conteudo_materiais;
create policy conteudo_materiais_leitura on public.conteudo_materiais
  for select to authenticated
  using (exists (select 1 from public.conteudos c where c.id = conteudo_id));

drop policy if exists jornadas_leitura on public.jornadas;
create policy jornadas_leitura on public.jornadas
  for select to anon, authenticated
  using (
    status_editorial = 'publicado'
    or (status_editorial = 'programado' and publicar_em is not null and publicar_em <= now())
    or public.tem_permissao('conteudos', 'visualizar')
  );

drop policy if exists jornada_modulos_leitura on public.jornada_modulos;
create policy jornada_modulos_leitura on public.jornada_modulos
  for select to anon, authenticated
  using (exists (select 1 from public.jornadas j where j.id = jornada_id));

drop policy if exists jornada_etapas_leitura on public.jornada_etapas;
create policy jornada_etapas_leitura on public.jornada_etapas
  for select to anon, authenticated
  using (exists (select 1 from public.jornadas j where j.id = jornada_id));

drop policy if exists etapa_conteudos_leitura on public.etapa_conteudos;
create policy etapa_conteudos_leitura on public.etapa_conteudos
  for select to authenticated
  using (exists (select 1 from public.jornada_etapas e where e.id = etapa_id));

drop policy if exists etapa_materiais_leitura on public.etapa_materiais;
create policy etapa_materiais_leitura on public.etapa_materiais
  for select to authenticated
  using (exists (select 1 from public.jornada_etapas e where e.id = etapa_id));

drop policy if exists jornada_planos_leitura on public.jornada_planos;
create policy jornada_planos_leitura on public.jornada_planos
  for select to authenticated
  using (exists (select 1 from public.jornadas j where j.id = jornada_id));

drop policy if exists etapa_planos_leitura on public.etapa_planos;
create policy etapa_planos_leitura on public.etapa_planos
  for select to authenticated
  using (exists (select 1 from public.jornada_etapas e where e.id = etapa_id));

drop policy if exists evangelhos_leitura on public.evangelhos;
create policy evangelhos_leitura on public.evangelhos
  for select to anon, authenticated
  using (true);

drop policy if exists areas_explorar_leitura on public.areas_explorar;
create policy areas_explorar_leitura on public.areas_explorar
  for select to anon, authenticated
  using (ativa or public.tem_permissao('conteudos', 'visualizar'));

drop policy if exists vitrine_itens_leitura on public.vitrine_itens;
create policy vitrine_itens_leitura on public.vitrine_itens
  for select to anon, authenticated
  using (
    (tipo = 'conteudo' and exists (select 1 from public.conteudos c where c.id = item_id))
    or (tipo = 'jornada' and exists (select 1 from public.jornadas j where j.id = item_id))
  );
