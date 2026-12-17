-- Último acesso da conta (PD-139).
-- A coluna estava prevista na migração de identidade, mas não existe no banco de
-- produção. A própria conta grava o valor na entrada; a administração lê com
-- permissão. Idempotente.

alter table public.usuarios add column if not exists ultimo_acesso timestamptz;

comment on column public.usuarios.ultimo_acesso is
  'Última entrada da conta. Atualizada pela própria conta no login e usada em Acesso recente.';
