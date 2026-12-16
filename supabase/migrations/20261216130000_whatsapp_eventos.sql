-- Avisos do WhatsApp (Meta) recebidos pelo servidor.
-- Só metadados operacionais: identificador do evento, tipo, situação e modelo.
-- Nunca o texto da mensagem, o telefone ou o conteúdo bruto do aviso.
-- Nada é apagado automaticamente; a retenção segue a política de privacidade.
-- Idempotente.

create table if not exists public.whatsapp_eventos (
  id uuid primary key default gen_random_uuid(),
  evento_id text not null unique,
  campo text not null,
  tipo text,
  status text,
  modelo text,
  motivo text,
  recebido_em timestamptz not null default now()
);

create index if not exists whatsapp_eventos_recentes on public.whatsapp_eventos (recebido_em desc);

alter table public.whatsapp_eventos enable row level security;

-- Nenhuma política: o navegador não lê nem escreve. Só o servidor (service_role).
grant all on public.whatsapp_eventos to service_role;
