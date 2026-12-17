-- Link da página hospedada do provedor (checkout do cartão), para reaproveitar
-- a mesma cobrança sem criar outra. Só o servidor acessa a tabela. Idempotente.

alter table public.pagamentos_gateway
  add column if not exists link text;
