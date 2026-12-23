-- Seleção do período grátis e áudio de boas-vindas. Idempotente.
-- ORDEM: aplicar só depois de o aplicativo com o período grátis estar no ar. A versão anterior
-- do aplicativo entenderia estes vínculos como 'só neste plano' e fecharia os itens para quem paga.

-- 1. Seleção inicial do grátis. Depois disso, a equipe muda em Admin > Planos.
insert into public.conteudo_planos (conteudo_id, plano_id)
select c.id, '30000000-0000-4000-8000-000000000000'
from public.conteudos c
where c.id in (
  '836d6f37-9c72-5ffb-80d0-b2ed82310ddb', -- Boas-vindas
  '020dc999-8cc9-59d5-8e4b-a65682693f29', -- Oração da manhã
  '20aaab76-338d-50ce-9d42-7d5729ccbff7', -- Oração da noite
  'aec91b6a-b837-5403-82f8-ead6ce7e4097', -- Dia 1: Você chegou
  '4e6c5941-384c-55d3-837f-7f2c10ca5b37', -- Dia 2: Um minuto não é pouco
  'a9d002f6-5e36-527f-9f2f-855b72f590ae', -- Dia 3: Comece pelo que você sente
  '812b5f02-8a8a-555d-8e9a-620b92f28976', -- Áudio do dia: O seu corpo está avisando
  '3fbb7f94-b1d3-5222-bb33-bc560e12a277', -- Áudio do dia: Você não é uma máquina
  '590da946-8f06-50f2-afb5-fd934353695f'  -- Áudio do dia: Você fala consigo como fala com quem ama?
)
on conflict do nothing;

insert into public.jornada_planos (jornada_id, plano_id)
select j.id, '30000000-0000-4000-8000-000000000000' from public.jornadas j where j.id = '57c32a04-2daf-527d-9477-6b1abcf39215'
on conflict do nothing;

insert into public.etapa_planos (etapa_id, plano_id)
select distinct ec.etapa_id, '30000000-0000-4000-8000-000000000000'::uuid
from public.etapa_conteudos ec
join public.jornada_etapas e on e.id = ec.etapa_id
where e.jornada_id = '57c32a04-2daf-527d-9477-6b1abcf39215' and e.numero <= 3
on conflict do nothing;

-- 2. Boas-vindas abre a tela Hoje todos os dias, para todas as pessoas.
update public.conteudos
set espacos = array_append(coalesce(espacos, '{}'), 'boas_vindas')
where id = '836d6f37-9c72-5ffb-80d0-b2ed82310ddb' and not ('boas_vindas' = any (coalesce(espacos, '{}')));
