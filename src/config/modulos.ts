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
  dashboard: { chave: 'dashboard', nome: 'Painel', acoes: ['visualizar'], delegavel: true },
  assinantes: { chave: 'assinantes', nome: 'Assinantes', acoes: ['visualizar', 'criar', 'editar', 'exportar'], delegavel: true },
  crm: { chave: 'crm', nome: 'CRM', acoes: ['visualizar', 'criar', 'editar', 'exportar'], delegavel: true },
  planos: { chave: 'planos', nome: 'Planos e assinaturas', acoes: ['visualizar', 'criar', 'editar', 'aprovar'], delegavel: true },
  acessos: { chave: 'acessos', nome: 'Gestão de acessos', acoes: ['visualizar', 'autorizar'], delegavel: true },
  audios_diarios: { chave: 'audios_diarios', nome: 'Áudios diários', acoes: ['visualizar', 'criar', 'editar', 'excluir', 'publicar', 'agendar', 'aprovar'], delegavel: true },
  conteudos: { chave: 'conteudos', nome: 'Conteúdos e bibliotecas', acoes: ['visualizar', 'criar', 'editar', 'excluir', 'publicar', 'agendar', 'aprovar'], delegavel: true },
  jornadas: { chave: 'jornadas', nome: 'Séries, Travessias e retiros', acoes: ['visualizar', 'criar', 'editar', 'excluir', 'publicar', 'agendar'], delegavel: true },
  categorias: { chave: 'categorias', nome: 'Categorias', acoes: ['visualizar', 'criar', 'editar', 'excluir'], delegavel: true },
  perguntas_diario: { chave: 'perguntas_diario', nome: 'Perguntas do diário', acoes: ['visualizar', 'criar', 'editar', 'excluir'], delegavel: true },
  modelos_planner: { chave: 'modelos_planner', nome: 'Modelos do planner', acoes: ['visualizar', 'criar', 'editar', 'excluir'], delegavel: true },
  editorial: { chave: 'editorial', nome: 'Calendário editorial', acoes: ['visualizar', 'agendar', 'aprovar'], delegavel: true },
  distribuicao: { chave: 'distribuicao', nome: 'Central inteligente', acoes: ['visualizar'], delegavel: true },
  automacoes: { chave: 'automacoes', nome: 'Automações', acoes: ['visualizar', 'criar', 'editar', 'gerenciar'], delegavel: true },
  notificacoes: { chave: 'notificacoes', nome: 'Notificações', acoes: ['visualizar', 'criar', 'agendar'], delegavel: true },
  marketing: { chave: 'marketing', nome: 'Marketing e relacionamento', acoes: ['visualizar', 'criar', 'editar', 'exportar'], delegavel: true },
  financeiro: { chave: 'financeiro', nome: 'Financeiro', acoes: ['visualizar', 'exportar'], delegavel: true },
  saques: { chave: 'saques', nome: 'Saques próprios', acoes: ['visualizar', 'criar'], delegavel: true },
  relatorios: { chave: 'relatorios', nome: 'Relatórios', acoes: ['visualizar', 'exportar'], delegavel: true },
  suporte: { chave: 'suporte', nome: 'Suporte', acoes: ['visualizar', 'editar'], delegavel: true },
  governanca: { chave: 'governanca', nome: 'Administradores e funções', acoes: ['visualizar', 'criar', 'editar', 'excluir', 'gerenciar'], delegavel: false },
  integracoes: { chave: 'integracoes', nome: 'Integrações', acoes: ['visualizar', 'editar', 'gerenciar'], delegavel: false },
  split: { chave: 'split', nome: 'Beneficiários e split', acoes: ['visualizar', 'criar', 'editar', 'gerenciar'], delegavel: false },
  config_distribuicao: { chave: 'config_distribuicao', nome: 'Configuração do motor', acoes: ['visualizar', 'editar'], delegavel: false },
  auditoria: { chave: 'auditoria', nome: 'Logs e Auditoria', acoes: ['visualizar', 'exportar'], delegavel: false },
  infraestrutura: { chave: 'infraestrutura', nome: 'Infraestrutura e LGPD', acoes: ['visualizar', 'gerenciar'], delegavel: false },
};

/** Escopos permitidos por módulo quando diferentes do padrão (PERMISSOES seção 3). */
export const ESCOPOS_RESTRITOS: Partial<Record<ModuloChave, readonly string[]>> = {
  financeiro: ['conta_365', 'agregado'],
  saques: ['conta_365'],
};
