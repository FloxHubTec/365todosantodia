-- Funções de referência da demonstração (decisão de 15/12/2026).
-- Cria a Coordenação 365 e completa a Editorial com o mesmo conjunto do adaptador
-- mock (src/mocks/dados.ts), para o menu mock e o real mostrarem as mesmas áreas.
-- Idempotente: não duplica funções, permissões nem vínculos.

insert into public.funcoes (id, nome, descricao, ativa)
values (
  '10000000-0000-4000-8000-000000000003',
  'Coordenação 365',
  'Acompanha a operação, atende pedidos de ajuda e organiza o relacionamento: prepara automações e avisos, que só entram em funcionamento com aprovação. Não altera preços, acessos nem exporta dados.',
  true
)
on conflict (nome) do nothing;

-- Grade completa: função, módulo, ação e escopo exatamente como no mock.
-- Em bloco sequencial, a permissão é criada antes de ser vinculada.
do $$
declare
  g record;
begin
for g in
  select * from (values
    -- Coordenação 365
    ('Coordenação 365', 'dashboard', 'visualizar', 'todos'),
    ('Coordenação 365', 'assinantes', 'visualizar', 'todos'),
    ('Coordenação 365', 'crm', 'visualizar', 'todos'),
    ('Coordenação 365', 'planos', 'visualizar', 'todos'),
    ('Coordenação 365', 'assinaturas', 'visualizar', 'todos'),
    ('Coordenação 365', 'acessos', 'visualizar', 'todos'),
    ('Coordenação 365', 'segmentos', 'visualizar', 'todos'),
    ('Coordenação 365', 'segmentos', 'criar', 'todos'),
    ('Coordenação 365', 'segmentos', 'editar', 'todos'),
    ('Coordenação 365', 'observacoes', 'visualizar', 'todos'),
    ('Coordenação 365', 'observacoes', 'criar', 'todos'),
    ('Coordenação 365', 'engajamento', 'visualizar', 'todos'),
    ('Coordenação 365', 'conteudos', 'visualizar', 'todos'),
    ('Coordenação 365', 'jornadas', 'visualizar', 'todos'),
    ('Coordenação 365', 'editorial', 'visualizar', 'todos'),
    ('Coordenação 365', 'distribuicao', 'visualizar', 'todos'),
    ('Coordenação 365', 'automacoes', 'visualizar', 'todos'),
    ('Coordenação 365', 'automacoes', 'criar', 'todos'),
    ('Coordenação 365', 'automacoes', 'editar', 'todos'),
    ('Coordenação 365', 'notificacoes', 'visualizar', 'todos'),
    ('Coordenação 365', 'notificacoes', 'criar', 'todos'),
    ('Coordenação 365', 'marketing', 'visualizar', 'todos'),
    ('Coordenação 365', 'suporte', 'visualizar', 'todos'),
    ('Coordenação 365', 'suporte', 'criar', 'todos'),
    ('Coordenação 365', 'suporte', 'editar', 'todos'),
    ('Coordenação 365', 'suporte', 'encaminhar', 'todos'),
    ('Coordenação 365', 'financeiro', 'visualizar', 'conta_365'),
    ('Coordenação 365', 'vendas', 'visualizar', 'todos'),
    ('Coordenação 365', 'transacoes', 'visualizar', 'todos'),
    ('Coordenação 365', 'recebimentos', 'visualizar', 'todos'),
    ('Coordenação 365', 'tarifas', 'visualizar', 'todos'),
    ('Coordenação 365', 'reembolsos', 'visualizar', 'todos'),
    ('Coordenação 365', 'cupons', 'visualizar', 'todos'),
    ('Coordenação 365', 'distribuicao_financeira', 'visualizar', 'todos'),
    ('Coordenação 365', 'relatorios', 'visualizar', 'todos'),
    -- Editorial
    ('Editorial', 'conteudos', 'visualizar', 'todos'),
    ('Editorial', 'conteudos', 'criar', 'todos'),
    ('Editorial', 'conteudos', 'editar', 'todos'),
    ('Editorial', 'conteudos', 'agendar', 'todos'),
    ('Editorial', 'conteudos', 'publicar', 'todos'),
    ('Editorial', 'conteudos', 'despublicar', 'todos'),
    ('Editorial', 'conteudos', 'previsualizar', 'todos'),
    ('Editorial', 'jornadas', 'visualizar', 'todos'),
    ('Editorial', 'jornadas', 'criar', 'todos'),
    ('Editorial', 'jornadas', 'editar', 'todos'),
    ('Editorial', 'jornadas', 'agendar', 'todos'),
    ('Editorial', 'jornadas', 'publicar', 'todos'),
    ('Editorial', 'jornadas', 'previsualizar', 'todos'),
    ('Editorial', 'midias', 'visualizar', 'todos'),
    ('Editorial', 'midias', 'criar', 'todos'),
    ('Editorial', 'autores', 'visualizar', 'todos'),
    ('Editorial', 'categorias', 'visualizar', 'todos'),
    ('Editorial', 'perguntas_diario', 'visualizar', 'todos'),
    ('Editorial', 'perguntas_diario', 'criar', 'todos'),
    ('Editorial', 'perguntas_diario', 'editar', 'todos'),
    ('Editorial', 'perguntas_diario', 'agendar', 'todos'),
    ('Editorial', 'perguntas_diario', 'publicar', 'todos'),
    ('Editorial', 'modelos_planner', 'visualizar', 'todos'),
    ('Editorial', 'audios_diarios', 'visualizar', 'todos'),
    ('Editorial', 'audios_diarios', 'agendar', 'todos'),
    ('Editorial', 'areas_app', 'visualizar', 'todos'),
    ('Editorial', 'institucional', 'visualizar', 'todos'),
    ('Editorial', 'editorial', 'visualizar', 'todos'),
    ('Editorial', 'distribuicao', 'visualizar', 'todos')
  ) as v(funcao, modulo, acao, escopo)
loop
  insert into public.permissoes (modulo, acao, escopo)
  values (g.modulo, g.acao, g.escopo)
  on conflict (modulo, acao, escopo) do nothing;

  insert into public.funcao_permissoes (funcao_id, permissao_id)
  select f.id, p.id
  from public.funcoes f
  join public.permissoes p on p.modulo = g.modulo and p.acao = g.acao and p.escopo = g.escopo
  where f.nome = g.funcao
  on conflict do nothing;
end loop;
end $$;
