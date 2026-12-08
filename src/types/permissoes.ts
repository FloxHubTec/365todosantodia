/** Chaves de módulo (docs/PERMISSOES.md, seção 3). */
export type ModuloChave =
  | 'dashboard'
  | 'assinantes'
  | 'crm'
  | 'planos'
  | 'acessos'
  | 'assinaturas'
  | 'segmentos'
  | 'observacoes'
  | 'engajamento'
  | 'audios_diarios'
  | 'conteudos'
  | 'jornadas'
  | 'categorias'
  | 'perguntas_diario'
  | 'modelos_planner'
  | 'midias'
  | 'autores'
  | 'areas_app'
  | 'institucional'
  | 'editorial'
  | 'distribuicao'
  | 'automacoes'
  | 'notificacoes'
  | 'marketing'
  | 'financeiro'
  | 'vendas'
  | 'transacoes'
  | 'recebimentos'
  | 'tarifas'
  | 'reembolsos'
  | 'conciliacao'
  | 'cupons'
  | 'ajustes_financeiros'
  | 'saques'
  | 'distribuicao_financeira'
  | 'carteira'
  | 'relatorios'
  | 'suporte'
  | 'governanca'
  | 'integracoes'
  | 'split'
  | 'config_distribuicao'
  | 'auditoria'
  | 'infraestrutura';

export type Acao =
  | 'visualizar'
  | 'criar'
  | 'editar'
  | 'excluir'
  | 'publicar'
  | 'agendar'
  | 'aprovar'
  | 'exportar'
  | 'autorizar'
  | 'gerenciar'
  | 'encaminhar'
  | 'despublicar'
  | 'arquivar'
  | 'previsualizar';

export type Escopo = 'todos' | 'proprios' | 'conta_365' | 'agregado';

export interface Permissao {
  modulo: ModuloChave;
  acao: Acao;
  escopo: Escopo;
}

export interface Funcao {
  id: string;
  nome: string;
  descricao: string;
  ativa: boolean;
  permissoes: Permissao[];
}

/** Permissão especial atribuída diretamente a um administrador. Negação vence concessão. */
export interface PermissaoIndividual extends Permissao {
  tipo: 'concessao' | 'negacao';
  motivo: string;
}
