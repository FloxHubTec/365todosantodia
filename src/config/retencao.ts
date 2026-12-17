/**
 * Política de retenção aprovada pela responsável em 17/12/2026 (PD-167).
 *
 * A fonte é única: a tela de Privacidade do ADM Master e a documentação leem daqui.
 * A purga automática dos registros vencidos ainda não roda: ela só será ligada
 * depois de um ensaio com relatório do que seria apagado, porque apagar auditoria
 * e dados financeiros é uma operação irreversível.
 */
export interface CategoriaRetencao {
  chave: string;
  /** O que é guardado. */
  nome: string;
  /** Por quanto tempo. */
  prazo: string;
  /** O que acontece depois ou o que ainda depende de aprovação. */
  observacao: string;
}

export const POLITICA_RETENCAO: CategoriaRetencao[] = [
  { chave: 'conta', nome: 'Conta e cadastro', prazo: 'Enquanto a conta existir; 30 dias após a exclusão', observacao: 'Depois disso, só o que a lei obrigar a guardar.' },
  { chave: 'pessoal', nome: 'Diário, humor e planner', prazo: 'Junto com a conta', observacao: 'Nunca retidos na administração, sem cópia administrativa.' },
  { chave: 'pagamentos', nome: 'Pagamentos e notas', prazo: '5 anos', observacao: 'Prazo fiscal, a confirmar com a contabilidade.' },
  { chave: 'suporte', nome: 'Chamados de suporte', prazo: '2 anos após o encerramento', observacao: 'Histórico e defesa; depois, eliminados.' },
  { chave: 'auditoria', nome: 'Logs e auditoria', prazo: '5 anos, imutáveis', observacao: 'Proposta conservadora; a assessoria jurídica pode reduzir.' },
  { chave: 'sessoes', nome: 'Sessões de suporte', prazo: '4 horas de duração', observacao: 'O registro da sessão fica na auditoria.' },
  { chave: 'exportacoes', nome: 'Exportações e arquivos gerados', prazo: '7 dias ou após o download', observacao: 'Hoje o arquivo fica no aparelho de quem exporta.' },
  { chave: 'segredos', nome: 'Segredos das integrações', prazo: 'Enquanto a integração existir; 30 dias após a rotação', observacao: 'O histórico não guarda o valor.' },
];
