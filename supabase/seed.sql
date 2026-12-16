-- Semente de desenvolvimento e teste. NUNCA aplicar em produção.
-- O Supabase CLI só executa este arquivo em `supabase db reset` local.
-- Não cria usuários: contas de teste vêm do Supabase Auth.
-- Idempotente pelos ids fixos.

insert into public.planos (id, nome, descricao, meses, preco_centavos, beneficios, versao)
values (
  '00000000-0000-4000-8000-000000000001',
  'Plano de teste',
  'Plano fictício para desenvolvimento.',
  1,
  1000,
  '["Acesso ao acervo de teste"]'::jsonb,
  1
)
on conflict do nothing;

insert into public.autores (id, nome, bio)
values ('00000000-0000-4000-8000-000000000002', 'Autor de teste', 'Autor fictício.')
on conflict do nothing;

insert into public.categorias (id, modulo, nome, slug, descricao, ordem)
values
  ('00000000-0000-4000-8000-000000000003', 'mente', 'Categoria de teste', 'categoria-de-teste', 'Categoria fictícia.', 0)
on conflict do nothing;

insert into public.midias (id, tipo, nome, formato, url, origem, direitos)
values (
  '00000000-0000-4000-8000-000000000004',
  'audio',
  'Áudio de teste',
  'audio/mpeg',
  'https://exemplo.test/audio-teste.mp3',
  'Teste',
  'Uso interno'
)
on conflict do nothing;

insert into public.conteudos (id, titulo, descricao, autor_id, categoria_id, tipo_midia, midia_id, status_editorial, data_publicacao)
values
  (
    '00000000-0000-4000-8000-000000000005',
    'Conteúdo publicado de teste',
    'Conteúdo fictício publicado.',
    '00000000-0000-4000-8000-000000000002',
    '00000000-0000-4000-8000-000000000003',
    'audio',
    '00000000-0000-4000-8000-000000000004',
    'publicado',
    current_date
  ),
  (
    '00000000-0000-4000-8000-000000000006',
    'Conteúdo em rascunho de teste',
    'Conteúdo fictício ainda não publicado.',
    '00000000-0000-4000-8000-000000000002',
    '00000000-0000-4000-8000-000000000003',
    'texto',
    null,
    'rascunho',
    null
  )
on conflict do nothing;

insert into public.conteudo_planos (conteudo_id, plano_id)
values (
  '00000000-0000-4000-8000-000000000005',
  '00000000-0000-4000-8000-000000000001'
)
on conflict do nothing;

insert into public.jornadas (id, tipo, modulo, slug, titulo, descricao, status_editorial)
values (
  '00000000-0000-4000-8000-000000000007',
  'serie',
  'escola',
  'serie-de-teste',
  'Série de teste',
  'Coleção fictícia para desenvolvimento.',
  'publicado'
)
on conflict do nothing;

insert into public.jornada_etapas (id, jornada_id, numero, titulo)
values (
  '00000000-0000-4000-8000-000000000008',
  '00000000-0000-4000-8000-000000000007',
  1,
  'Primeira etapa de teste'
)
on conflict do nothing;

insert into public.etapa_conteudos (etapa_id, conteudo_id)
values (
  '00000000-0000-4000-8000-000000000008',
  '00000000-0000-4000-8000-000000000005'
)
on conflict do nothing;

insert into public.areas_explorar (id, titulo, descricao, icone, destino, ordem)
values (
  '00000000-0000-4000-8000-000000000009',
  'Área de teste',
  'Área fictícia do Explorar.',
  'livro',
  '/app/explorar/biblioteca/leituras',
  0
)
on conflict do nothing;

insert into public.vitrine_itens (secao, tipo, item_id, ordem)
values
  ('destaques', 'conteudo', '00000000-0000-4000-8000-000000000005', 0),
  ('novidades', 'jornada', '00000000-0000-4000-8000-000000000007', 0)
on conflict do nothing;

insert into public.mensagens_acolhimento (id, ordem, texto)
values (
  '00000000-0000-4000-8000-000000000010',
  0,
  'Um lugar para cuidar da vida enquanto ela acontece.'
)
on conflict do nothing;
