/**
 * Repasse da FloxHub em cada venda: valor por mês da regra vigente vezes os meses contratados.
 * No cartão parcelado o Asaas divide esse total entre as parcelas; à vista e no PIX vai de uma vez.
 */
import { carteiraEmissora } from './asaas';
import { carteiraDaFloxhub } from './clienteGateway';
import { regraSplitVigente } from './cupom';
import { registrar } from './log';
import type { RegraSplit } from './split';

export interface RepasseDaVenda {
  splitValorFixoCentavos: number | null;
  walletId: string | null;
}

export type MotivoSemRepasse = 'sem_carteira' | 'sem_regra' | 'meses_invalidos' | 'valor_insuficiente' | 'carteira_da_propria_conta';

/** Regra pura. O valor nunca é reduzido: quando não cabe, a venda segue sem repasse e é sinalizada. */
export function calcularRepasse(e: {
  regra: Pick<RegraSplit, 'valorFixoCentavos'> | null;
  meses: unknown;
  valorCentavos: number;
  carteira: string | null;
  carteiraEmissora: string | null;
}): RepasseDaVenda & { motivo: MotivoSemRepasse | null } {
  const sem = (motivo: MotivoSemRepasse) => ({ splitValorFixoCentavos: null, walletId: null, motivo });
  if (!e.carteira) return sem('sem_carteira');
  if (!e.regra || e.regra.valorFixoCentavos <= 0) return sem('sem_regra');
  // O Asaas recusa a cobrança inteira quando o split aponta para a própria conta.
  if (e.carteira === e.carteiraEmissora) return sem('carteira_da_propria_conta');
  const meses = Number(e.meses);
  if (!Number.isInteger(meses) || meses < 1) return sem('meses_invalidos');
  const total = e.regra.valorFixoCentavos * meses;
  if (total >= e.valorCentavos) return sem('valor_insuficiente');
  return { splitValorFixoCentavos: total, walletId: e.carteira, motivo: null };
}

export async function repasseDaVenda(pagamento: { id: string; valorCentavos: number; meses: unknown }): Promise<RepasseDaVenda> {
  const carteira = await carteiraDaFloxhub();
  if (!carteira) return { splitValorFixoCentavos: null, walletId: null };
  const [regra, emissora] = await Promise.all([regraSplitVigente(new Date().toISOString().slice(0, 10)), carteiraEmissora()]);
  const { motivo, ...repasse } = calcularRepasse({ regra, meses: pagamento.meses, valorCentavos: pagamento.valorCentavos, carteira, carteiraEmissora: emissora });
  if (motivo) registrar('erro', 'venda_sem_repasse', { pagamento_id: pagamento.id, motivo });
  return repasse;
}

/**
 * Final da carteira que emite as cobranças, para o monitoramento conferir de quem é a conta.
 * O identificador inteiro e a chave não saem do servidor.
 */
export async function finalDaCarteiraEmissora(): Promise<string | null> {
  return (await carteiraEmissora())?.slice(-4) ?? null;
}
