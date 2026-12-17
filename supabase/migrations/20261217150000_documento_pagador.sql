-- Documento do pagador (CPF ou CNPJ) para criar o cliente no provedor de pagamento.
-- Guardado só no cadastro do assinante, em dígitos. Leitura pela própria pessoa (RLS já
-- existente em assinantes); escrita apenas pelo servidor. Nunca vai para logs ou auditoria.
-- Idempotente.

alter table public.assinantes
  add column if not exists cpf_cnpj text;

alter table public.assinantes
  drop constraint if exists assinantes_cpf_cnpj_check;

alter table public.assinantes
  add constraint assinantes_cpf_cnpj_check
  check (cpf_cnpj is null or cpf_cnpj ~ '^([0-9]{11}|[0-9]{14})$');

comment on column public.assinantes.cpf_cnpj is
  'CPF (11 dígitos) ou CNPJ (14 dígitos) do pagador. Dado pessoal: nunca registrar em log ou auditoria.';
