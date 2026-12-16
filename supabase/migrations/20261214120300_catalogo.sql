-- Catálogo editorial (MODELO_DE_DADOS, seção Conteúdo).
-- O acervo é único: conteúdo, jornada, etapa e mídia se referenciam por id.
-- Nada é copiado: a mesma mídia serve a vários conteúdos, e o mesmo conteúdo
-- aparece em várias coleções.
-- Idempotente.

create table if not exists public.autores (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  foto_url text,
  bio text,
  papeis text[] not null default array['autor'],
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

drop trigger if exists autores_atualizado_em on public.autores;
create trigger autores_atualizado_em
  before update on public.autores
  for each row execute function public.marcar_atualizado_em();

create table if not exists public.categorias (
  id uuid primary key default gen_random_uuid(),
  modulo text not null check (modulo in ('espiritualidade', 'mente', 'escola', 'pausa', 'explorar')),
  nome text not null,
  slug text not null,
  descricao text,
  icone text,
  imagem_url text,
  pai_id uuid references public.categorias (id) on delete set null,
  ordem integer not null default 0,
  ativa boolean not null default true,
  arquivada boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (modulo, slug)
);

create index if not exists categorias_pai on public.categorias (pai_id);

drop trigger if exists categorias_atualizado_em on public.categorias;
create trigger categorias_atualizado_em
  before update on public.categorias
  for each row execute function public.marcar_atualizado_em();

create table if not exists public.midias (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('audio', 'video', 'pdf', 'legenda', 'imagem')),
  nome text not null,
  formato text not null,
  tamanho_bytes bigint check (tamanho_bytes is null or tamanho_bytes >= 0),
  duracao_segundos integer check (duracao_segundos is null or duracao_segundos >= 0),
  paginas integer check (paginas is null or paginas >= 0),
  url text not null,
  origem text not null default '',
  direitos text not null default '',
  autor text,
  versao integer not null default 1 check (versao > 0),
  status text not null default 'ativo' check (status in ('ativo', 'substituido', 'removido')),
  permite_download boolean not null default false,
  cadastrado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists midias_tipo_status on public.midias (tipo, status);

drop trigger if exists midias_atualizado_em on public.midias;
create trigger midias_atualizado_em
  before update on public.midias
  for each row execute function public.marcar_atualizado_em();

create table if not exists public.legendas (
  midia_id uuid not null references public.midias (id) on delete cascade,
  idioma text not null,
  rotulo text not null,
  url text not null,
  primary key (midia_id, idioma)
);

create table if not exists public.conteudos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  autor_id uuid references public.autores (id) on delete set null,
  descricao text not null default '',
  categoria_id uuid references public.categorias (id) on delete set null,
  palavras_chave text[] not null default '{}',
  tipo_midia text not null check (tipo_midia in ('audio', 'video', 'texto', 'pdf', 'exercicio')),
  midia_id uuid references public.midias (id) on delete set null,
  arquivo_url text,
  formato text,
  tamanho_bytes bigint,
  paginas integer,
  capa_midia_id uuid references public.midias (id) on delete set null,
  capa_url text,
  duracao_segundos integer,
  texto text[],
  fonte text,
  roteiro jsonb,
  checklist text[],
  pratica text,
  bibliotecas text[] not null default '{}',
  somente_em_colecao boolean not null default false,
  data_producao date,
  data_publicacao date,
  classificacao_temporal text not null default 'atemporal'
    check (classificacao_temporal in ('atemporal', 'sazonal', 'data_especifica', 'sequencial', 'exclusivo')),
  data_especifica date,
  janela jsonb,
  reutilizavel boolean not null default true,
  espacos text[] not null default '{}',
  status_editorial text not null default 'rascunho'
    check (status_editorial in ('rascunho', 'incompleto', 'aguardando_publicacao', 'programado', 'publicado', 'despublicado', 'arquivado')),
  derivado_de uuid references public.conteudos (id) on delete set null,
  publicar_em timestamptz,
  permite_download boolean not null default false,
  validade_ate date,
  indisponivel boolean not null default false,
  demonstrativo boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists conteudos_publicacao on public.conteudos (status_editorial, publicar_em);
create index if not exists conteudos_categoria on public.conteudos (categoria_id);
create index if not exists conteudos_autor on public.conteudos (autor_id);
create index if not exists conteudos_midia on public.conteudos (midia_id);

drop trigger if exists conteudos_atualizado_em on public.conteudos;
create trigger conteudos_atualizado_em
  before update on public.conteudos
  for each row execute function public.marcar_atualizado_em();

create table if not exists public.conteudo_categorias_secundarias (
  conteudo_id uuid not null references public.conteudos (id) on delete cascade,
  categoria_id uuid not null references public.categorias (id) on delete cascade,
  primary key (conteudo_id, categoria_id)
);

create table if not exists public.conteudo_planos (
  conteudo_id uuid not null references public.conteudos (id) on delete cascade,
  plano_id uuid not null references public.planos (id) on delete cascade,
  primary key (conteudo_id, plano_id)
);

create table if not exists public.conteudo_materiais (
  conteudo_id uuid not null references public.conteudos (id) on delete cascade,
  material_id uuid not null references public.conteudos (id) on delete cascade,
  primary key (conteudo_id, material_id),
  check (conteudo_id <> material_id)
);

create table if not exists public.jornadas (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('retiro', 'travessia', 'treinamento', 'serie', 'curso')),
  modulo text not null check (modulo in ('espiritualidade', 'mente', 'escola', 'pausa', 'explorar')),
  slug text not null unique,
  titulo text not null,
  subtitulo text,
  descricao text not null default '',
  finalidade text not null default '',
  autor_id uuid references public.autores (id) on delete set null,
  apresentador_id uuid references public.autores (id) on delete set null,
  categoria_id uuid references public.categorias (id) on delete set null,
  capa_url text,
  capa_midia_id uuid references public.midias (id) on delete set null,
  duracao_dias integer check (duracao_dias is null or duracao_dias > 0),
  duracao_estimada_minutos integer check (duracao_estimada_minutos is null or duracao_estimada_minutos > 0),
  liberacao_modo text not null default 'imediata'
    check (liberacao_modo in ('imediata', 'diaria', 'datas', 'sequencial', 'calendario_coletivo')),
  inicio_coletivo date,
  janela jsonb,
  edicao text,
  acesso_apos_periodo boolean not null default true,
  palavras_chave text[] not null default '{}',
  status_editorial text not null default 'rascunho'
    check (status_editorial in ('rascunho', 'incompleto', 'aguardando_publicacao', 'programado', 'publicado', 'despublicado', 'arquivado')),
  publicar_em timestamptz,
  ordem integer not null default 0,
  demonstrativo boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists jornadas_publicacao on public.jornadas (status_editorial, publicar_em);

drop trigger if exists jornadas_atualizado_em on public.jornadas;
create trigger jornadas_atualizado_em
  before update on public.jornadas
  for each row execute function public.marcar_atualizado_em();

create table if not exists public.jornada_modulos (
  id uuid primary key default gen_random_uuid(),
  jornada_id uuid not null references public.jornadas (id) on delete cascade,
  titulo text not null,
  descricao text,
  ordem integer not null default 0
);

create index if not exists jornada_modulos_jornada on public.jornada_modulos (jornada_id, ordem);

create table if not exists public.jornada_etapas (
  id uuid primary key default gen_random_uuid(),
  jornada_id uuid not null references public.jornadas (id) on delete cascade,
  modulo_id uuid references public.jornada_modulos (id) on delete set null,
  numero integer not null check (numero > 0),
  titulo text not null,
  descricao text,
  texto text[],
  pergunta text,
  libera_em date,
  permite_anotacoes boolean not null default false,
  unique (jornada_id, numero)
);

create index if not exists jornada_etapas_jornada on public.jornada_etapas (jornada_id, numero);

create table if not exists public.etapa_conteudos (
  etapa_id uuid not null references public.jornada_etapas (id) on delete cascade,
  conteudo_id uuid not null references public.conteudos (id) on delete cascade,
  ordem integer not null default 0,
  primary key (etapa_id, conteudo_id)
);

create table if not exists public.etapa_materiais (
  etapa_id uuid not null references public.jornada_etapas (id) on delete cascade,
  material_id uuid not null references public.conteudos (id) on delete cascade,
  primary key (etapa_id, material_id)
);

create table if not exists public.jornada_planos (
  jornada_id uuid not null references public.jornadas (id) on delete cascade,
  plano_id uuid not null references public.planos (id) on delete cascade,
  primary key (jornada_id, plano_id)
);

create table if not exists public.etapa_planos (
  etapa_id uuid not null references public.jornada_etapas (id) on delete cascade,
  plano_id uuid not null references public.planos (id) on delete cascade,
  primary key (etapa_id, plano_id)
);

create table if not exists public.evangelhos (
  data date primary key,
  tempo_liturgico text,
  referencia text,
  texto text[],
  fonte text,
  traducao text,
  reflexao jsonb,
  audio_conteudo_id uuid references public.conteudos (id) on delete set null,
  demonstrativo boolean not null default false,
  atualizado_em timestamptz not null default now()
);

create table if not exists public.areas_explorar (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  descricao text not null default '',
  icone text not null default '',
  destino text not null,
  ordem integer not null default 0,
  ativa boolean not null default true
);

-- Referências da vitrine do Explorar. item_id aponta para conteudos ou jornadas,
-- por isso não há chave estrangeira única.
create table if not exists public.vitrine_itens (
  id uuid primary key default gen_random_uuid(),
  secao text not null check (secao in ('destaques', 'recomendados', 'novidades')),
  tipo text not null check (tipo in ('conteudo', 'jornada')),
  item_id uuid not null,
  ordem integer not null default 0,
  unique (secao, tipo, item_id)
);
