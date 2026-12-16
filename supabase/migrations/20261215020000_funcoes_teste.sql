-- Funções administrativas de teste (decisão 3 de 15/12/2026).
-- Usadas para exercitar matriz, simulador e delegação. Não alteram o ADM Master.
-- Idempotente: não duplica funções nem permissões já existentes.
-- Observação: funções só valem para administradores 365; Master já tem acesso integral.

insert into public.funcoes (id, nome, descricao, ativa)
values
  ('10000000-0000-4000-8000-000000000001', 'Editorial', 'Conteúdos, jornadas e mídias da Administração 365.', true),
  ('10000000-0000-4000-8000-000000000002', 'Relacionamento', 'Assinantes, CRM, automações e suporte.', true)
on conflict (id) do nothing;

insert into public.permissoes (id, modulo, acao, escopo)
values
  ('20000000-0000-4000-8000-000000000001', 'conteudos', 'visualizar', 'todos'),
  ('20000000-0000-4000-8000-000000000002', 'conteudos', 'editar', 'todos'),
  ('20000000-0000-4000-8000-000000000003', 'jornadas', 'visualizar', 'todos'),
  ('20000000-0000-4000-8000-000000000004', 'midias', 'visualizar', 'todos'),
  ('20000000-0000-4000-8000-000000000005', 'assinantes', 'visualizar', 'todos'),
  ('20000000-0000-4000-8000-000000000006', 'crm', 'visualizar', 'todos'),
  ('20000000-0000-4000-8000-000000000007', 'automacoes', 'visualizar', 'todos'),
  ('20000000-0000-4000-8000-000000000008', 'suporte', 'visualizar', 'todos')
on conflict do nothing;

insert into public.funcao_permissoes (funcao_id, permissao_id)
values
  ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002'),
  ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003'),
  ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004'),
  ('10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000005'),
  ('10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000006'),
  ('10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000007'),
  ('10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000008')
on conflict do nothing;
