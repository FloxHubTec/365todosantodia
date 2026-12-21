/**
 * Cupom de desconto no checkout do assinante.
 *
 * O cupom é cadastrado pelo ADM em `dados_administrativos` (financeiro/cupons).
 * O navegador envia só o código: desconto, valor final e limites são decididos
 * aqui, com a chave de serviço, e o valor nunca vem do cliente.
 */
import { clienteServidor } from './clienteServidor';
import { ErroApi } from './erros';
import { calcularSplit, regraVigente, type RegraSplit } from './split';

export interface CupomParaCheckout {
  codigo: string;
  tipo: 'percentual' | 'valor';
  /** Percentual em pontos-base (10% = 1000) ou valor em centavos. */
  valor: number;
  vigenciaInicio: string;
  vigenciaFim: string;
  planosElegiveis: string[];
  limiteUsos: number | null;
  limitePorPessoa: number;
  status: string;
}

export interface PlanoParaCupom {
  id: string;
  precoCentavos: number;
  meses: number;
}

export interface PreviaCupom {
  valido: boolean;
  motivo: string | null;
  descontoCentavos: number;
  finalCentavos: number;
}

/** Pagamentos que ainda podem virar venda contam como uso (reserva a vaga). */
const SITUACOES_QUE_CONTAM = ['aguardando', 'iniciado', 'confirmado'];

/** Mesma conta da SPA (src/utils/financeiro.ts): pontos-base ou valor fixo, limitado ao preço. */
export function descontoDoCupom(cupom: Pick<CupomParaCheckout, 'tipo' | 'valor'>, precoCentavos: number): number {
  const bruto = cupom.tipo === 'percentual' ? Math.round((precoCentavos * cupom.valor) / 10_000) : cupom.valor;
  return Math.min(precoCentavos, Math.max(0, bruto));
}

export interface ContextoDeRecusa {
  planoId: string;
  /** Data civil (YYYY-MM-DD). */
  hoje: string;
  usosTotais: number;
  usosDaPessoa: number;
}

export function motivoDeRecusa(cupom: CupomParaCheckout, ctx: ContextoDeRecusa): string | null {
  if (cupom.status !== 'ativo') return 'Este cupom não está ativo.';
  if (ctx.hoje < cupom.vigenciaInicio) return 'Este cupom ainda não está valendo.';
  if (ctx.hoje > cupom.vigenciaFim) return 'Este cupom expirou.';
  if (!cupom.planosElegiveis.includes(ctx.planoId)) return 'Este cupom não vale para este plano.';
  if (cupom.limiteUsos !== null && ctx.usosTotais >= cupom.limiteUsos) return 'Este cupom já foi todo usado.';
  if (ctx.usosDaPessoa >= cupom.limitePorPessoa) return 'Você já usou este cupom.';
  return null;
}

/** Avaliação completa: recusa, desconto e se o valor final ainda cobre a regra do split. */
export function avaliarCupomDoCheckout(
  cupom: CupomParaCheckout,
  plano: PlanoParaCupom,
  ctx: ContextoDeRecusa & { regra: RegraSplit | null },
): PreviaCupom {
  const motivo = motivoDeRecusa(cupom, ctx);
  const descontoCentavos = motivo ? 0 : descontoDoCupom(cupom, plano.precoCentavos);
  const finalCentavos = plano.precoCentavos - descontoCentavos;
  const regra = ctx.regra;
  const cobreRegra = regra !== null && finalCentavos > 0 && calcularSplit(regra, regra.versao, finalCentavos, plano.meses) !== null;
  if (!motivo && !cobreRegra) {
    return { valido: false, motivo: 'Com este desconto o valor não cobre a regra financeira.', descontoCentavos: 0, finalCentavos: plano.precoCentavos };
  }
  return { valido: !motivo, motivo, descontoCentavos, finalCentavos };
}

/** Regra de split vigente na data; null quando nenhuma cobre o dia. */
export async function regraSplitVigente(data: string): Promise<RegraSplit | null> {
  const { data: linhas, error } = await clienteServidor().from('regras_split_versoes').select('versao, valor_fixo_centavos, vigente_desde, vigente_ate');
  if (error) throw new ErroApi('INTERNO', 'Não foi possível conferir a regra financeira agora.', { causa: error });
  const regras: RegraSplit[] = (linhas ?? []).map((r) => ({
    versao: Number(r.versao),
    valorFixoCentavos: Number(r.valor_fixo_centavos),
    vigenteDesde: String(r.vigente_desde ?? ''),
    vigenteAte: (r.vigente_ate as string | null) ?? null,
  }));
  return regraVigente(regras, data);
}

async function carregarCupons(): Promise<CupomParaCheckout[]> {
  const { data, error } = await clienteServidor().from('dados_administrativos').select('dados').eq('modulo', 'financeiro').eq('colecao', 'cupons');
  if (error) throw new ErroApi('INTERNO', 'Não foi possível conferir o cupom agora.', { causa: error });
  return (data ?? [])
    .map((linha) => linha.dados as CupomParaCheckout)
    .filter((c): c is CupomParaCheckout => Boolean(c) && typeof c.codigo === 'string');
}

async function contarUsos(codigo: string, assinanteId?: string): Promise<number> {
  let consulta = clienteServidor()
    .from('pagamentos')
    .select('id', { count: 'exact', head: true })
    .eq('condicoes->>cupomCodigo', codigo)
    .in('situacao', SITUACOES_QUE_CONTAM);
  if (assinanteId) consulta = consulta.eq('assinante_id', assinanteId);
  const { count, error } = await consulta;
  if (error) throw new ErroApi('INTERNO', 'Não foi possível conferir o cupom agora.', { causa: error });
  return count ?? 0;
}

/** Prévia do cupom para um plano e uma pessoa, com a regra do split vigente hoje. */
export async function preverCupom(codigo: string, plano: PlanoParaCupom, assinanteId: string, hoje: string): Promise<PreviaCupom> {
  const limpo = codigo.trim().toUpperCase();
  const cupom = (await carregarCupons()).find((c) => c.codigo === limpo);
  if (!cupom) return { valido: false, motivo: 'Este cupom não existe.', descontoCentavos: 0, finalCentavos: plano.precoCentavos };
  const [usosTotais, usosDaPessoa, regra] = await Promise.all([contarUsos(cupom.codigo), contarUsos(cupom.codigo, assinanteId), regraSplitVigente(hoje)]);
  return avaliarCupomDoCheckout(cupom, plano, { planoId: plano.id, hoje, usosTotais, usosDaPessoa, regra });
}
