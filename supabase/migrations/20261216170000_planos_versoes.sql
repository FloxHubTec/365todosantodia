-- Histórico comercial, versão futura e arquivamento de planos (PD-187).
-- A tabela `planos` continua sendo a versão em vigor lida pelo aplicativo.
-- Cada mudança de condição comercial também vira uma linha em `planos_versoes`,
-- com as condições congeladas; assinaturas guardam as próprias condições (RN-02.11).
-- A escrita é só do servidor (service_role, sem política de escrita). Idempotente.

alter table public.planos
  add column if not exists arquivado_em timestamptz,
  add column if not exists vigente_desde timestamptz not null default now();

create table if not exists public.planos_versoes (
  id uuid primary key default gen_random_uuid(),
  plano_id uuid not null references public.planos (id) on delete cascade,
  versao integer not null check (versao > 0),
  -- Plano completo no formato da interface (camelCase), como foi aprovado.
  dados jsonb not null,
  vigente_desde timestamptz not null,
  vigente_ate timestamptz,
  situacao text not null default 'vigente' check (situacao in ('vigente', 'encerrada', 'futura')),
  alterada_por text,
  criada_em timestamptz not null default now()
);

create index if not exists planos_versoes_plano on public.planos_versoes (plano_id, vigente_desde desc);

-- No máximo uma versão futura programada por plano.
create unique index if not exists planos_versoes_futura_unica
  on public.planos_versoes (plano_id)
  where situacao = 'futura';

alter table public.planos_versoes enable row level security;

drop policy if exists planos_versoes_leitura on public.planos_versoes;
create policy planos_versoes_leitura on public.planos_versoes
  for select to authenticated
  using (true);

grant select on public.planos_versoes to authenticated;
-- A escrita é só do servidor, com a chave de serviço.
grant select, insert, update, delete on public.planos_versoes to service_role;

-- Planos que já existiam ganham a versão em vigor no histórico.
insert into public.planos_versoes (plano_id, versao, dados, vigente_desde, situacao, alterada_por)
select
  p.id,
  p.versao,
  jsonb_build_object(
    'id', p.id,
    'nome', p.nome,
    'descricao', p.descricao,
    'meses', p.meses,
    'precoCentavos', p.preco_centavos,
    'beneficios', p.beneficios,
    'ativo', p.ativo,
    'ilustrativo', p.ilustrativo,
    'versao', p.versao,
    'cobranca', p.cobranca,
    'metodos', p.metodos,
    'parcelasMaximas', p.parcelas_maximas,
    'renovacao', p.renovacao,
    'arquivadoEm', p.arquivado_em,
    'vigenteDesde', p.vigente_desde
  ),
  p.vigente_desde,
  'vigente',
  'migração PD-187'
from public.planos p
where not exists (
  select 1 from public.planos_versoes v where v.plano_id = p.id
);
