-- Assinatura do Evangelho do dia (decisão de 20/12/2026): cada Evangelho leva a
-- assinatura de um autor cadastrado (Padre Alex), com a fonte como referência.
alter table public.evangelhos
  add column if not exists autor_id uuid references public.autores (id) on delete set null;
