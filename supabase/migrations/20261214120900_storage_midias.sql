-- Armazenamento das mídias protegidas (Fase 2, Etapa 5).
--
-- Bucket privado: nenhuma leitura direta por anon ou authenticated.
-- O servidor (service_role) grava os arquivos e emite URLs assinadas de curta
-- duração depois de conferir o plano. Sem política, o acesso é negado.
-- Idempotente.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'midias',
  'midias',
  false,
  52428800,
  array[
    'audio/mpeg',
    'audio/mp4',
    'audio/ogg',
    'video/mp4',
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'text/vtt'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Nenhuma política para anon/authenticated neste bucket: a leitura acontece
-- apenas pela URL assinada. O service_role ignora RLS e é quem grava e assina.
-- Se um dia houver upload direto pelo navegador, a política deve ser específica
-- por pasta e por dono, nunca ampla.
