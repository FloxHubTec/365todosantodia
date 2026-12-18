/**
 * Manutenção da base (ADM Master, módulo `infraestrutura`, não delegável).
 *
 * Só existe no ambiente real: na demonstração não há banco para reiniciar. As
 * validações de tela são repetidas no servidor, que também confere a identidade
 * do Master antes de apagar qualquer coisa.
 */
import {
  executarManutencaoNoServidor,
  governancaNoServidor,
  obterManutencaoNoServidor,
  type PreviaManutencao,
  type ResultadoManutencao,
} from '@/adapters/supabase/governancaRemota';
import { ErroEditorial } from '@/types/erros';
import { exigir, type Operador } from './gestao';

export type { PreviaManutencao, ResultadoManutencao };

const MOTIVO_MINIMO = 10;

export async function obterManutencao(op: Operador | null): Promise<PreviaManutencao | null> {
  exigir(op, 'infraestrutura', 'visualizar');
  if (!governancaNoServidor()) return null;
  return obterManutencaoNoServidor();
}

export async function executarManutencao(
  op: Operador | null,
  acao: 'bloquear_contas_teste' | 'reiniciar',
  dados: { motivo: string; confirmacao?: string },
): Promise<ResultadoManutencao> {
  exigir(op, 'infraestrutura', 'gerenciar');
  if (dados.motivo.trim().length < MOTIVO_MINIMO) {
    throw new ErroEditorial('Explique o motivo.', [{ campo: 'motivo', texto: `Explique o motivo em pelo menos ${MOTIVO_MINIMO} caracteres.` }]);
  }
  if (acao === 'reiniciar' && !dados.confirmacao?.trim()) {
    throw new ErroEditorial('Confirme a operação.', [{ campo: 'confirmacao', texto: 'Digite o seu e-mail para confirmar.' }]);
  }
  if (!governancaNoServidor()) {
    throw new ErroEditorial('Indisponível na demonstração', [{ campo: 'geral', texto: 'A manutenção da base só existe com o servidor conectado.' }]);
  }
  return executarManutencaoNoServidor(acao, dados);
}
