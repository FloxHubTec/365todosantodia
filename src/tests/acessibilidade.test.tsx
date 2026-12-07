import axe from 'axe-core';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IDS, pagamentos } from '@/mocks/dados';
import { renderizarApp, type PerfilTeste } from './auxiliares';

const COMPROVANTE = pagamentos.find((p) => p.assinanteId === IDS.assinanteDemo && p.situacao === 'confirmado')?.id ?? '';

/**
 * Verificação automática com axe-core (regras WCAG A e AA). jsdom não calcula
 * cores, então o contraste é verificado à parte (DESIGN_SYSTEM seção 3 e testes visuais).
 */
async function violacoes(container: HTMLElement) {
  const resultado = await axe.run(container, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    rules: { 'color-contrast': { enabled: false } },
  });
  return resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

const CASOS: Array<[string, string, PerfilTeste | undefined, string | RegExp]> = [
  ['boas-vindas', '/boas-vindas', undefined, /cuidar da vida/],
  ['entrar', '/entrar', undefined, 'Entrar na minha conta'],
  ['cadastro', '/cadastro', undefined, 'Seus dados'],
  ['recuperar senha', '/recuperar-senha', undefined, 'Recuperar minha senha'],
  ['recuperar acesso', '/recuperar-acesso', undefined, 'Não lembro meu e-mail'],
  ['tutorial', '/tutorial', undefined, /./],
  ['instalar', '/instalar', undefined, 'Instalar no celular'],
  ['ajuda', '/ajuda', undefined, 'Ajuda com o aplicativo'],
  ['tópico de ajuda', '/ajuda/senha', undefined, /./],
  ['visualização pública', '/visualizacao', undefined, 'Ajustar visualização'],
  ['termos', '/termos', undefined, /Termos/],
  ['privacidade', '/privacidade', undefined, /privacidade/i],
  ['minha assinatura', '/app/perfil/assinatura', 'assinante', 'Minha assinatura'],
  ['alterar foto', '/app/perfil/foto', 'assinante', 'Minha foto'],
  ['hoje', '/app/hoje', 'assinante', /Maria/],
  ['perfil', '/app/perfil', 'assinante', 'Meu Perfil'],
  ['avisos', '/app/avisos', 'assinante', 'Avisos'],
  ['minha espiritualidade', '/app/espiritualidade', 'assinante', 'Minha Espiritualidade'],
  ['evangelho', '/app/espiritualidade/evangelho', 'assinante', 'Evangelho do dia'],
  ['oração', '/app/espiritualidade/oracao/noite', 'assinante', 'Oração da noite'],
  ['exame', '/app/espiritualidade/exame', 'assinante', 'Exame de consciência da noite'],
  ['retiros', '/app/espiritualidade/retiros', 'assinante', 'Retiros digitais'],
  ['retiro', '/app/espiritualidade/retiros/retiro-de-advento', 'assinante', 'Retiro de Advento'],
  ['minhas práticas', '/app/espiritualidade/historico', 'assinante', 'Minhas práticas'],
  ['minha mente', '/app/mente', 'assinante', 'Minha Mente'],
  ['categoria', '/app/mente/ansiedade', 'assinante', 'Ansiedade'],
  ['treinamento', '/app/mente/treinamentos/fortemente', 'assinante', 'Fortemente'],
  ['pausa', '/app/pausa', 'assinante', 'Preciso de uma Pausa'],
  ['pausa por tema', '/app/pausa/fe', 'assinante', 'Fé'],
  ['conteúdo', '/app/conteudo/cont-mente-limites-1', 'assinante', 'Dizer não sem culpa'],
  ['player', '/app/ouvir/cont-pausa-fe', 'assinante', 'Quando a fé parece pequena'],
  ['apoio', '/app/apoio', 'assinante', 'Quando procurar ajuda'],
  ['ajustar visualização', '/app/perfil/visualizacao', 'assinante', 'Ajustar visualização'],
  ['explorar', '/app/explorar', 'assinante', 'Explorar'],
  ['busca', '/app/explorar/busca?q=fam%C3%ADlia', 'assinante', 'Buscar'],
  ['biblioteca de áudios', '/app/explorar/biblioteca/audios', 'assinante', 'Biblioteca de Áudios'],
  ['biblioteca de ferramentas', '/app/explorar/biblioteca/ferramentas', 'assinante', 'Ferramentas Práticas'],
  ['tema do explorar', '/app/explorar/tema/vida-cotidiana', 'assinante', 'Vida cotidiana'],
  ['escola da vida', '/app/escola', 'assinante', 'Escola da Vida'],
  ['progresso na escola', '/app/escola/progresso', 'assinante', 'Meu progresso na Escola'],
  ['série', '/app/escola/series/conversar-melhor-em-familia', 'assinante', 'Conversar melhor em família'],
  ['aula com vídeo', '/app/escola/aulas/aula-familia-1', 'assinante', 'Ouvir de verdade'],
  ['aula com roteiro', '/app/escola/aulas/aula-familia-3', 'assinante', 'Falar com cuidado'],
  ['travessias', '/app/travessias', 'assinante', 'Travessias'],
  ['travessia', '/app/travessias/7-dias-de-gratidao', 'assinante', '7 dias de gratidão'],
  ['etapa bloqueada', '/app/travessias/caminho-do-advento/etapa/3', 'assinante', 'Alegrar-se'],
  ['leitor de texto', '/app/conteudo/cont-leitura-tempo/ler', 'assinante', 'O tempo que a gente tem'],
  ['leitor de PDF', '/app/conteudo/cont-ebook-oracao/ler', 'assinante', 'Pequeno guia de oração pessoal'],
  ['checklist', '/app/conteudo/cont-checklist-noite', 'assinante', /noite/i],
  ['meu diário', '/app/diario', 'assinante', 'Meu Diário'],
  ['escrever', '/app/diario/escrever', 'assinante', 'Escrever no meu diário'],
  ['responder pergunta', '/app/diario/escrever?tipo=pergunta', 'assinante', 'Responder à pergunta de hoje'],
  ['registro do diário', '/app/diario/reg-demo-2', 'assinante', 'Planos para o domingo'],
  ['minhas reflexões', '/app/diario/reflexoes', 'assinante', 'Minhas reflexões'],
  ['reflexões em calendário', '/app/diario/reflexoes?ver=calendario&data=2026-12-05', 'assinante', 'Minhas reflexões'],
  ['calendário emocional', '/app/diario/calendario', 'assinante', 'Como me sinto'],
  ['exportar registros', '/app/diario/exportar', 'assinante', 'Exportar meus registros'],
  ['privacidade do diário', '/app/diario/privacidade', 'assinante', 'Como seus registros são guardados'],
  ['favoritos do diário', '/app/diario/favoritos', 'assinante', 'Favoritos'],
  ['meu planner', '/app/planner', 'assinante', 'Meu Planner'],
  ['semana', '/app/planner/semana', 'assinante', 'Minha semana'],
  ['mês', '/app/planner/mes', 'assinante', 'Meu mês'],
  ['minhas tarefas', '/app/planner/tarefas', 'assinante', 'Minhas tarefas'],
  ['nova tarefa', '/app/planner/tarefas/nova', 'assinante', 'Adicionar tarefa'],
  ['metas', '/app/planner/metas', 'assinante', 'Minhas metas'],
  ['meta', '/app/planner/metas/meta-demo-1', 'assinante', 'Ler um livro por mês'],
  ['hábitos', '/app/planner/habitos', 'assinante', 'Meus hábitos'],
  ['gratidão', '/app/planner/gratidao', 'assinante', 'Minha gratidão'],
  ['lembretes', '/app/planner/lembretes', 'assinante', 'Meus lembretes'],
  ['histórico do planner', '/app/planner/historico', 'assinante', 'Histórico de atividades'],
  ['modelos', '/app/planner/modelos', 'assinante', 'Modelos de planejamento'],
  ['perfil do administrador', '/app/perfil', 'administrador', 'Meu Perfil'],
  ['perfil do ADM Master', '/app/perfil', 'master', 'Meu Perfil'],
  ['assinatura da equipe', '/app/perfil/assinatura', 'administrador', 'Minha assinatura'],
  // PROMPT 08: perfil, jornada, conteúdos, assinatura, checkout, pagamentos e conta.
  ['editar meus dados', '/app/perfil/editar', 'assinante', 'Editar meus dados'],
  ['minha jornada 365', '/app/perfil/jornada', 'assinante', 'Minha Jornada 365'],
  ['meu progresso', '/app/perfil/progresso', 'assinante', 'Meu progresso'],
  ['meu histórico', '/app/perfil/historico', 'assinante', 'Meu histórico'],
  ['meus favoritos', '/app/perfil/favoritos', 'assinante', 'Meus favoritos'],
  ['meus downloads', '/app/perfil/downloads', 'assinante', 'Meus downloads'],
  ['planos', '/app/planos', 'assinante', 'Planos disponíveis'],
  ['checkout', `/app/checkout/${IDS.planoAnual}`, 'assinante', 'Anual'],
  ['gerenciar renovação', '/app/perfil/assinatura/renovacao', 'assinante', 'Gerenciar renovação'],
  ['cancelar assinatura', '/app/perfil/assinatura/cancelar', 'assinante', 'Cancelar assinatura'],
  ['meus pagamentos', '/app/perfil/pagamentos', 'assinante', 'Meus pagamentos'],
  ['comprovante', `/app/perfil/pagamentos/${COMPROVANTE}`, 'assinante', 'Comprovante'],
  ['notificações', '/app/perfil/notificacoes', 'assinante', 'Preferências de notificações'],
  ['segurança e privacidade', '/app/perfil/seguranca', 'assinante', 'Segurança e privacidade'],
  ['Hoje do ADM Master', '/app/hoje', 'master', /, Operação!$/],
  ['painel administrativo', '/admin', 'administrador', 'Dashboard'],
  ['assinantes', '/admin/assinantes', 'administrador', 'Todos os assinantes'],
  // PROMPT 09: gestão de assinantes, CRM, planos, assinaturas, acessos, suporte e relatórios.
  ['ficha do assinante', `/admin/assinantes/${IDS.assinanteDemo}`, 'administrador', /^Maria/],
  ['crm', '/admin/crm', 'administrador', 'CRM'],
  ['segmentos', '/admin/segmentos', 'administrador', 'Segmentos'],
  ['planos (gestão)', '/admin/planos', 'master', 'Planos'],
  ['editar plano', `/admin/planos/${IDS.planoAnual}`, 'master', 'Anual'],
  ['assinaturas (gestão)', '/admin/assinaturas', 'administrador', 'Assinaturas'],
  ['vencimentos', '/admin/assinaturas/vencimentos', 'administrador', 'Vencimentos'],
  ['renovações', '/admin/assinaturas/renovacoes', 'administrador', 'Renovações'],
  ['cancelamentos', '/admin/assinaturas/cancelamentos', 'administrador', 'Cancelamentos'],
  ['gestão de acessos', '/admin/acessos', 'administrador', 'Gestão de acessos'],
  ['acesso de uma pessoa', `/admin/acessos/${IDS.assinanteDemo}`, 'master', /^Acesso de /],
  ['engajamento', '/admin/engajamento', 'administrador', 'Engajamento'],
  ['central de suporte', '/admin/suporte', 'administrador', 'Central de suporte'],
  ['solicitações', '/admin/suporte/solicitacoes', 'administrador', 'Solicitações'],
  ['pedido de ajuda (equipe)', '/admin/suporte/chamado-101', 'administrador', 'CH-000101: O áudio para no meio'],
  ['relatórios', '/admin/relatorios', 'master', 'Relatórios'],
  ['relatório da base', '/admin/relatorios/base', 'master', 'Base de assinantes'],
  ['busca no painel', '/admin/busca?q=maria', 'administrador', 'Busca no painel'],
  ['suporte técnico master', '/master/suporte', 'master', 'Central de suporte técnico'],
  ['pedir ajuda', '/app/ajuda/pedido', 'assinante', 'Pedir ajuda com o aplicativo'],
  ['meus pedidos de ajuda', '/app/ajuda/pedidos', 'assinante', 'Meus pedidos de ajuda'],
  ['painel master', '/master', 'master', 'Painel Master'],
  ['auditoria', '/master/auditoria', 'master', 'Logs e auditoria'],
  ['não encontrada', '/nao-existe', undefined, 'Não encontramos esta página'],
];

describe('acessibilidade automática (axe-core)', () => {
  it.each(CASOS)('%s sem violações', async (_nome, caminho, perfil, titulo) => {
    const { container } = renderizarApp(caminho, perfil);
    await screen.findByRole('heading', { level: 1, name: titulo }, { timeout: 3000 });
    // Aguarda dados simulados terminarem de carregar.
    await new Promise((r) => setTimeout(r, 60));
    expect(await violacoes(container)).toEqual([]);
  });
});
