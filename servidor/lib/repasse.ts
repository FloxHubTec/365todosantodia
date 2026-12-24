/**
 * Repasse da FloxHub em cada venda: valor por mês da regra vigente vezes os meses contratados.
 * No cartão parcelado o Asaas divide esse total entre as parcelas; à vista e no PIX vai de uma vez.
 */
import { atualizarSplit, carteiraEmissora, converterReaisParaCentavos } from './asaas';
import { registrarEvento } from './auditoria';
import { carteiraDaFloxhub } from './clienteGateway';
import { clienteServidor } from './clienteServidor';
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

export interface SplitDaCobranca {
  walletId?: string;
  fixedValue?: number | null;
  totalValue?: number | null;
}

/** Quanto a cobrança destina à carteira, em centavos. */
export function repasseNaCobranca(splits: SplitDaCobranca[] | null | undefined, carteira: string): number {
  return (splits ?? [])
    .filter((s) => s.walletId === carteira)
    .reduce((soma, s) => soma + (converterReaisParaCentavos(s.totalValue ?? s.fixedValue ?? undefined) ?? 0), 0);
}

/**
 * O checkout do parcelado também aceita pagar à vista, e o Asaas só documenta
 * `totalFixedValue` para parcelamento. Quando a pessoa paga de uma vez, confere se o
 * repasse saiu inteiro e, se não, corrige a cobrança. O resultado fica na auditoria.
 */
export async function conferirRepasseAVista(pagamentoId: string, cobranca: { id: string; split?: SplitDaCobranca[] | null }): Promise<void> {
  const { data, error } = await clienteServidor().from('pagamentos').select('valor_centavos, metodo, parcelas, condicoes').eq('id', pagamentoId).maybeSingle();
  if (error) throw error;
  if (!data || data.metodo !== 'cartao' || Number(data.parcelas ?? 1) <= 1) return;
  // Cobrança criada sem split porque o Asaas barrou: o valor já está anotado para acerto à parte.
  // Vale o último evento: a anotação é anulada quando a cobrança não chega a ser criada.
  const { data: devido, error: erroDevido } = await clienteServidor()
    .from('eventos_auditoria')
    .select('acao')
    .in('acao', ['repasse_devido', 'repasse_devido_anulado'])
    .eq('dados->>pagamento_id', pagamentoId)
    .order('ocorrido_em', { ascending: false })
    .limit(1);
  if (erroDevido) throw erroDevido;
  if (devido?.[0]?.acao === 'repasse_devido') return;
  const { splitValorFixoCentavos: esperado, walletId } = await repasseDaVenda({
    id: pagamentoId,
    valorCentavos: Number(data.valor_centavos),
    meses: (data.condicoes as Record<string, unknown> | null)?.meses,
  });
  if (!walletId || esperado === null) return;
  const enviado = repasseNaCobranca(cobranca.split, walletId);
  if (enviado === esperado) return;

  let corrigido = true;
  try {
    await atualizarSplit(cobranca.id, walletId, esperado);
  } catch {
    corrigido = false;
  }
  await registrarEvento({
    categoria: 'pagamento',
    acao: corrigido ? 'repasse_corrigido' : 'repasse_divergente',
    ator: { id: '', nome: 'servidor', perfil: 'sistema' },
    resultado: corrigido ? 'sucesso' : 'falha',
    detalhe: corrigido ? 'Repasse da FloxHub corrigido em compra paga à vista.' : 'Repasse da FloxHub diferente do esperado em compra paga à vista.',
    dados: { pagamento_id: pagamentoId, esperado_centavos: esperado, enviado_centavos: enviado },
  });
}

/** Venda que o provedor não deixa dividir: a parte da FloxHub fica na auditoria, para acerto à parte. */
export async function anotarRepasseDevido(pagamentoId: string, valorCentavos: number | null, detalhe: string): Promise<void> {
  if (!valorCentavos) return;
  await registrarEvento({
    categoria: 'pagamento',
    acao: 'repasse_devido',
    ator: { id: '', nome: 'servidor', perfil: 'sistema' },
    resultado: 'falha',
    detalhe,
    dados: { pagamento_id: pagamentoId, valor_centavos: valorCentavos },
  });
}
