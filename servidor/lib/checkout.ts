/**
 * Regras puras do checkout do assinante.
 *
 * A SPA mostra o resumo, mas quem decide operação, valor, parcelas e condições é
 * o servidor, a partir do plano gravado no banco. O navegador nunca envia preço.
 */
import { ErroApi } from './erros';

/** Plano do período grátis de 3 dias (migração 20261224000000). O mesmo id fica em src/utils/acessoInstitucional.ts. */
export const PLANO_GRATIS = '30000000-0000-4000-8000-000000000000';

export interface PlanoParaCheckout {
  id: string;
  nome: string;
  meses: number;
  precoCentavos: number;
  beneficios: string[];
  ativo: boolean;
  arquivadoEm: string | null;
  versao: number;
  cobranca: 'recorrente' | 'unica';
  metodos: string[];
  parcelasMaximas: number;
}

export interface AssinaturaParaCheckout {
  planoId: string;
  situacao: string;
  /** Data civil (YYYY-MM-DD) ou instante ISO. */
  vencimento: string | null;
}

export type OperacaoCheckout = 'contratacao' | 'renovacao' | 'alteracao' | 'reativacao';
export type MetodoCheckout = 'pix' | 'cartao';

const ATE_O_FIM_DO_DIA = 'T23:59:59Z';

function vigente(assinatura: AssinaturaParaCheckout | null, agora: Date): boolean {
  if (!assinatura?.vencimento) return false;
  const fim = assinatura.vencimento.length === 10 ? `${assinatura.vencimento}${ATE_O_FIM_DO_DIA}` : assinatura.vencimento;
  return Date.parse(fim) > agora.getTime();
}

/**
 * Mesma regra da SPA (src/utils/comercial.ts): sem assinatura é contratação;
 * vencida ou cancelada é reativação; vigente no mesmo plano renova, em outro troca.
 */
export function operacaoDoCheckout(assinatura: AssinaturaParaCheckout | null, planoId: string, agora: Date = new Date()): OperacaoCheckout {
  if (!assinatura || assinatura.situacao === 'pendente') return 'contratacao';
  // Do período grátis para um plano é a primeira contratação: começa a valer na hora.
  if (assinatura.planoId === PLANO_GRATIS) return 'contratacao';
  const encerrada = ['expirada', 'cancelada', 'suspensa'].includes(assinatura.situacao) || !vigente(assinatura, agora);
  if (encerrada) return 'reativacao';
  return assinatura.planoId === planoId ? 'renovacao' : 'alteracao';
}

/** PIX é sempre à vista; cartão aceita até o máximo do plano. */
export function parcelasDoCheckout(plano: Pick<PlanoParaCheckout, 'parcelasMaximas'>, metodo: MetodoCheckout): number[] {
  return metodo === 'pix' ? [1] : Array.from({ length: Math.max(1, plano.parcelasMaximas) }, (_, i) => i + 1);
}

function somarMeses(data: string, meses: number): string {
  const d = new Date(data.length === 10 ? `${data}T00:00:00Z` : data);
  d.setUTCMonth(d.getUTCMonth() + meses);
  return d.toISOString();
}

/**
 * Início e fim do novo período (PD-123): renovação, troca e reativação de assinatura
 * vigente somam ao vencimento; contratação começa agora.
 */
export function novaVigenciaDoCheckout(
  operacao: OperacaoCheckout,
  atual: AssinaturaParaCheckout | null,
  meses: number,
  agora: Date = new Date(),
): { inicio: string; vencimento: string } {
  const somar = Boolean(atual && vigente(atual, agora) && ['renovacao', 'reativacao', 'alteracao'].includes(operacao));
  const inicio = somar && atual?.vencimento ? atual.vencimento : agora.toISOString();
  return { inicio, vencimento: somarMeses(inicio, Math.max(1, meses)) };
}

/** Condições congeladas no pagamento, iguais ao formato usado pela SPA (RN-02.11). */
export function montarCondicoesDoCheckout(
  plano: PlanoParaCheckout,
  metodo: MetodoCheckout,
  parcelas: number,
  regraFinanceiraVersao: number,
  agora: Date = new Date(),
): Record<string, unknown> {
  if (!plano.ativo || plano.arquivadoEm) throw new ErroApi('DADOS_INVALIDOS', 'Este plano não está disponível agora.');
  if (!plano.metodos.includes(metodo)) throw new ErroApi('DADOS_INVALIDOS', 'Esta forma de pagamento não está disponível para o plano.');
  if (!parcelasDoCheckout(plano, metodo).includes(parcelas)) throw new ErroApi('DADOS_INVALIDOS', 'O número de parcelas não é válido para este plano.');
  if (!Number.isInteger(plano.meses) || plano.meses < 1) throw new ErroApi('DADOS_INVALIDOS', 'Este plano não está disponível agora.');

  return {
    planoId: plano.id,
    planoNome: plano.nome,
    planoVersao: plano.versao,
    meses: plano.meses,
    valorCentavos: plano.precoCentavos,
    beneficios: plano.beneficios,
    cobranca: plano.cobranca,
    metodo,
    parcelas,
    regraFinanceiraVersao,
    contratadaEm: agora.toISOString(),
  };
}
