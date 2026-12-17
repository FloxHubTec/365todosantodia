-- Segunda aprovação de saques acima de R$ 500,00 (PD-163, decisão de 17/12/2026).
-- O limite e a exigência são decididos no servidor; esta coluna guarda quem aprovou.
-- A transferência real continua exclusiva do ADM Master e depende da configuração
-- de segurança da conta Asaas. Idempotente.

alter table public.saques add column if not exists aprovado_por text;

comment on column public.saques.aprovado_por is
  'Segunda aprovação do saque, obrigatória acima de R$ 500,00 e diferente de quem solicitou e confirmou.';
