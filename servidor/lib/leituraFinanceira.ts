/**
 * Leitura financeira por perfil.
 *
 * O ADM Master lê tudo. O administrador lê só as seções que as telas liberadas para
 * ele usam, com a permissão conferida aqui, e nunca recebe dados da carteira da FloxHub.
 */
import { podeNoServidor } from './autorizacaoAdministrativa';
import type { ContaAutenticada } from './conta';
import type { SecaoFinanceira } from './dadosFinanceiros';
import { ErroApi } from './erros';

const CARTEIRA_DO_365 = 'casa365';

/** Módulos que montam vendas e transações, e por isso precisam da conciliação e das regras. */
const CENTRAL_FINANCEIRA = [
  'reembolsos',
  'financeiro',
  'vendas',
  'transacoes',
  'recebimentos',
  'tarifas',
  'conciliacao',
  'distribuicao_financeira',
  'carteira',
  'relatorios',
];

/** Seções abertas a administradores e os módulos que dão direito a cada uma. */
const MODULOS_POR_SECAO: Partial<Record<SecaoFinanceira, string[]>> = {
  conciliacao: CENTRAL_FINANCEIRA,
  regras: CENTRAL_FINANCEIRA,
  saques: ['carteira', 'distribuicao_financeira'],
  beneficiarios: ['carteira'],
};

export async function exigirLeituraFinanceira(conta: ContaAutenticada, secao: SecaoFinanceira | undefined): Promise<void> {
  if (conta.tipo === 'master') return;
  for (const modulo of (secao && MODULOS_POR_SECAO[secao]) ?? []) {
    if (await podeNoServidor(conta, modulo, 'visualizar')) return;
  }
  throw new ErroApi('SEM_PERMISSAO', 'Sua conta não tem permissão para ver estes dados.');
}

interface DadosComCarteira {
  saques: unknown[];
  beneficiarios: unknown[];
}

/** Tira da resposta o que é da carteira da FloxHub quando quem pede não é o ADM Master. */
export function recortarParaConta<T extends DadosComCarteira>(conta: Pick<ContaAutenticada, 'tipo'>, dados: T): T {
  if (conta.tipo === 'master') return dados;
  const campo = (item: unknown, nome: string) => (item as Record<string, unknown> | null)?.[nome];
  return {
    ...dados,
    saques: dados.saques.filter((s) => campo(s, 'beneficiario_id') === CARTEIRA_DO_365),
    beneficiarios: dados.beneficiarios.filter((b) => campo(b, 'id') === CARTEIRA_DO_365),
  };
}
