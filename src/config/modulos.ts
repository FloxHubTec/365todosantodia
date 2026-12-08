import type { Acao, ModuloChave } from '@/types';

export interface DefinicaoModulo {
  chave: ModuloChave;
  nome: string;
  acoes: Acao[];
  /** Falso: exclusivo do ADM Master, nunca concedível (PERMISSOES seção 4). */
  delegavel: boolean;
}

/** Catálogo oficial de módulos e ações (docs/PERMISSOES.md, seção 3). */
export const MODULOS: Record<ModuloChave, DefinicaoModulo> = {
  dashboard: { chave: 'dashboard', nome: 'Dashboard', acoes: ['visualizar'], delegavel: true },
  assinantes: { chave: 'assinantes', nome: 'Assinantes', acoes: ['visualizar', 'criar', 'editar', 'exportar'], delegavel: true },
  crm: { chave: 'crm', nome: 'CRM e fichas', acoes: ['visualizar', 'exportar'], delegavel: true },
  planos: { chave: 'planos', nome: 'Planos e benefícios', acoes: ['visualizar', 'criar', 'editar', 'aprovar', 'gerenciar'], delegavel: true },
  acessos: { chave: 'acessos', nome: 'Gestão de acessos', acoes: ['visualizar', 'autorizar'], delegavel: true },
  assinaturas: { chave: 'assinaturas', nome: 'Assinaturas, vencimentos, renovações e cancelamentos', acoes: ['visualizar', 'exportar'], delegavel: true },
  segmentos: { chave: 'segmentos', nome: 'Segmentos e etiquetas', acoes: ['visualizar', 'criar', 'editar', 'excluir'], delegavel: true },
  observacoes: { chave: 'observacoes', nome: 'Observações administrativas', acoes: ['visualizar', 'criar', 'editar'], delegavel: true },
  engajamento: { chave: 'engajamento', nome: 'Indicadores de engajamento', acoes: ['visualizar'], delegavel: true },
  audios_diarios: { chave: 'audios_diarios', nome: 'Programação dos áudios diários', acoes: ['visualizar', 'agendar'], delegavel: true },
  conteudos: { chave: 'conteudos', nome: 'Conteúdos e bibliotecas', acoes: ['visualizar', 'criar', 'editar', 'aprovar', 'agendar', 'publicar', 'despublicar', 'arquivar', 'excluir', 'previsualizar', 'exportar'], delegavel: true },
  jornadas: { chave: 'jornadas', nome: 'Séries, cursos, Travessias e retiros', acoes: ['visualizar', 'criar', 'editar', 'aprovar', 'agendar', 'publicar', 'despublicar', 'arquivar', 'excluir', 'previsualizar'], delegavel: true },
  categorias: { chave: 'categorias', nome: 'Categorias e subcategorias', acoes: ['visualizar', 'criar', 'editar', 'arquivar', 'excluir'], delegavel: true },
  midias: { chave: 'midias', nome: 'Biblioteca de mídias', acoes: ['visualizar', 'criar', 'editar', 'arquivar', 'excluir'], delegavel: true },
  autores: { chave: 'autores', nome: 'Autores, colaboradores e apresentadores', acoes: ['visualizar', 'criar', 'editar', 'arquivar'], delegavel: true },
  perguntas_diario: { chave: 'perguntas_diario', nome: 'Perguntas do diário', acoes: ['visualizar', 'criar', 'editar', 'aprovar', 'agendar', 'publicar', 'despublicar', 'arquivar', 'excluir', 'previsualizar'], delegavel: true },
  modelos_planner: { chave: 'modelos_planner', nome: 'Modelos e sugestões do planner', acoes: ['visualizar', 'criar', 'editar', 'aprovar', 'agendar', 'publicar', 'despublicar', 'arquivar', 'excluir', 'previsualizar'], delegavel: true },
  areas_app: { chave: 'areas_app', nome: 'Hoje, Evangelho, mensagens e Explorar', acoes: ['visualizar', 'editar', 'agendar'], delegavel: true },
  institucional: { chave: 'institucional', nome: 'Conteúdos institucionais e canais de suporte', acoes: ['visualizar', 'editar'], delegavel: true },
  editorial: { chave: 'editorial', nome: 'Central, calendário e pendências editoriais', acoes: ['visualizar', 'exportar'], delegavel: true },
  distribuicao: { chave: 'distribuicao', nome: 'Central de distribuição, histórico e simulador', acoes: ['visualizar', 'gerenciar', 'exportar'], delegavel: true },
  automacoes: { chave: 'automacoes', nome: 'Automações, modelos de mensagem e fila', acoes: ['visualizar', 'criar', 'editar', 'gerenciar'], delegavel: true },
  notificacoes: { chave: 'notificacoes', nome: 'Notificações', acoes: ['visualizar', 'criar', 'agendar'], delegavel: true },
  marketing: { chave: 'marketing', nome: 'Marketing e relacionamento', acoes: ['visualizar', 'criar', 'editar', 'exportar'], delegavel: true },
  financeiro: { chave: 'financeiro', nome: 'Central financeira (dashboard)', acoes: ['visualizar', 'exportar'], delegavel: true },
  vendas: { chave: 'vendas', nome: 'Vendas e fichas financeiras', acoes: ['visualizar', 'exportar'], delegavel: true },
  transacoes: { chave: 'transacoes', nome: 'Transações, cobranças, estornos e contestações', acoes: ['visualizar', 'exportar', 'gerenciar'], delegavel: true },
  recebimentos: { chave: 'recebimentos', nome: 'Contas a receber, liquidações e recorrência', acoes: ['visualizar', 'exportar'], delegavel: true },
  tarifas: { chave: 'tarifas', nome: 'Tarifas autorizadas', acoes: ['visualizar'], delegavel: true },
  reembolsos: { chave: 'reembolsos', nome: 'Reembolsos', acoes: ['visualizar', 'criar', 'aprovar'], delegavel: true },
  conciliacao: { chave: 'conciliacao', nome: 'Conciliação financeira', acoes: ['visualizar', 'gerenciar'], delegavel: true },
  cupons: { chave: 'cupons', nome: 'Descontos e cupons', acoes: ['visualizar', 'criar', 'editar', 'gerenciar'], delegavel: true },
  ajustes_financeiros: { chave: 'ajustes_financeiros', nome: 'Ajustes financeiros', acoes: ['visualizar', 'criar'], delegavel: false },
  saques: { chave: 'saques', nome: 'Saques próprios', acoes: ['visualizar', 'criar'], delegavel: true },
  distribuicao_financeira: { chave: 'distribuicao_financeira', nome: 'Distribuição financeira, simulador e conciliação do split', acoes: ['visualizar', 'exportar'], delegavel: true },
  carteira: { chave: 'carteira', nome: 'Carteira, extrato e recebimentos futuros da própria empresa', acoes: ['visualizar', 'exportar'], delegavel: true },
  relatorios: { chave: 'relatorios', nome: 'Relatórios', acoes: ['visualizar', 'exportar'], delegavel: true },
  suporte: { chave: 'suporte', nome: 'Suporte', acoes: ['visualizar', 'criar', 'editar', 'encaminhar'], delegavel: true },
  governanca: { chave: 'governanca', nome: 'Administradores e funções', acoes: ['visualizar', 'criar', 'editar', 'excluir', 'gerenciar'], delegavel: false },
  integracoes: { chave: 'integracoes', nome: 'Integrações', acoes: ['visualizar', 'editar', 'gerenciar'], delegavel: false },
  split: { chave: 'split', nome: 'Beneficiários e split', acoes: ['visualizar', 'criar', 'editar', 'gerenciar'], delegavel: false },
  config_distribuicao: { chave: 'config_distribuicao', nome: 'Configuração do motor e diagnóstico', acoes: ['visualizar', 'editar'], delegavel: false },
  auditoria: { chave: 'auditoria', nome: 'Logs e Auditoria', acoes: ['visualizar', 'exportar'], delegavel: false },
  infraestrutura: { chave: 'infraestrutura', nome: 'Infraestrutura e LGPD', acoes: ['visualizar', 'gerenciar'], delegavel: false },
};

/** Nome de cada ação para pessoas (menus, prévias e mensagens). */
export const NOME_ACAO: Record<Acao, string> = {
  visualizar: 'Ver',
  criar: 'Criar',
  editar: 'Editar',
  excluir: 'Excluir',
  publicar: 'Publicar',
  agendar: 'Programar',
  aprovar: 'Aprovar',
  exportar: 'Exportar',
  autorizar: 'Autorizar',
  gerenciar: 'Gerenciar',
  encaminhar: 'Encaminhar à FloxHub',
  despublicar: 'Despublicar',
  arquivar: 'Arquivar',
  previsualizar: 'Pré-visualizar',
};

/** Escopos permitidos por módulo quando diferentes do padrão (PERMISSOES seção 3). */
export const ESCOPOS_RESTRITOS: Partial<Record<ModuloChave, readonly string[]>> = {
  financeiro: ['conta_365', 'agregado'],
  saques: ['conta_365'],
  carteira: ['conta_365'],
};
