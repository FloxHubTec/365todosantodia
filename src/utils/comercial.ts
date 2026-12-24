/**
 * Regras comerciais puras (PROMPT 08). Fonte única para valores, parcelas, condições e
 * vigências: telas, serviços e o adaptador simulado usam estas funções e nunca calculam
 * preço por conta própria. Valores sempre em centavos inteiros (RN-10.2).
 */
import { POLITICA_VIGENCIA, REGRA_FINANCEIRA_VIGENTE } from '@/config/comercial';
import { PLANO_GRATIS } from './acessoInstitucional';
import type { Assinatura, Centavos, CondicoesContratadas, EventoAssinatura, MetodoPagamento, OperacaoAssinatura, Plano } from '@/types';

/**
 * A pessoa já teve acesso antes desta contratação, nos 3 dias grátis ou como assinante?
 * Ela recebe "Que bom que você voltou" no lugar das boas-vindas.
 */
export function estaVoltando(evento: EventoAssinatura, eventos: EventoAssinatura[]): boolean {
  if (evento.tipo === 'reativacao') return true;
  if (evento.tipo !== 'contratacao') return false;
  return eventos.some((x) => x.assinanteId === evento.assinanteId && x.id !== evento.id && x.em < evento.em && ['periodo_gratis', 'contratacao', 'renovacao', 'reativacao'].includes(x.tipo));
}

/** Divide o total em parcelas inteiras; a diferença de arredondamento vai para a última (RN-11.8). */
export function dividirEmParcelas(total: Centavos, parcelas: number): Centavos[] {
  const n = Math.max(1, Math.floor(parcelas));
  const base = Math.floor(total / n);
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? total - base * (n - 1) : base));
}

/** Valor equivalente por mês, só para comparação. Nunca é cobrado assim em plano de pagamento único. */
export const valorPorMes = (plano: Pick<Plano, 'precoCentavos' | 'meses'>): Centavos => Math.round(plano.precoCentavos / plano.meses);

export const textoDuracao = (meses: number) => (meses === 1 ? '1 mês' : meses === 12 ? '12 meses' : `${meses} meses`);

export function somarMeses(iso: string, meses: number): string {
  const d = new Date(iso);
  d.setUTCMonth(d.getUTCMonth() + meses);
  return d.toISOString();
}

/** "12 parcelas de R$ 33,25" ou, com resto de arredondamento, "11 parcelas de R$ 33,25 e 1 de R$ 33,33". */
export function textoParcelas(total: Centavos, parcelas: number, formatar: (c: Centavos) => string): string {
  if (parcelas <= 1) return `à vista, ${formatar(total)}`;
  const valores = dividirEmParcelas(total, parcelas);
  const primeira = valores[0] ?? total;
  const ultima = valores[valores.length - 1] ?? total;
  if (primeira === ultima) return `${parcelas} parcelas de ${formatar(primeira)}`;
  return `${parcelas - 1} parcelas de ${formatar(primeira)} e 1 de ${formatar(ultima)}`;
}

/** Opções de parcelas que o plano aceita para o método. PIX é sempre à vista. */
export const parcelasPermitidas = (plano: Pick<Plano, 'parcelasMaximas'>, metodo: MetodoPagamento): number[] =>
  metodo === 'pix' ? [1] : Array.from({ length: Math.max(1, plano.parcelasMaximas) }, (_, i) => i + 1);

export class ErroCondicoes extends Error {}

/** Condições congeladas no momento da contratação (RN-02.11). */
export function montarCondicoes(plano: Plano, metodo: MetodoPagamento, parcelas: number, agora: Date = new Date()): CondicoesContratadas {
  if (!plano.ativo) throw new ErroCondicoes('plano_inativo');
  if (!plano.metodos.includes(metodo)) throw new ErroCondicoes('metodo_indisponivel');
  if (!parcelasPermitidas(plano, metodo).includes(parcelas)) throw new ErroCondicoes('parcelas_invalidas');
  return {
    planoId: plano.id,
    planoNome: plano.nome,
    planoVersao: plano.versao,
    meses: plano.meses,
    valorCentavos: plano.precoCentavos,
    beneficios: [...plano.beneficios],
    cobranca: plano.cobranca,
    metodo,
    parcelas,
    regraFinanceiraVersao: REGRA_FINANCEIRA_VIGENTE.versao,
    contratadaEm: agora.toISOString(),
  };
}

const vigente = (a: Assinatura | null, agora: Date) => Boolean(a && new Date(a.vencimento).getTime() > agora.getTime());

/**
 * Qual operação o checkout faz para o plano escolhido. Sem assinatura: contratação. Vencida ou
 * cancelada sem período restante: reativação. Vigente no mesmo plano: renovação; em outro: troca.
 */
export function operacaoPara(assinatura: Assinatura | null, planoId: string, agora: Date = new Date()): OperacaoAssinatura {
  if (!assinatura || assinatura.situacao === 'pendente') return 'contratacao';
  // Do período grátis para um plano é a primeira contratação: começa a valer na hora.
  if (assinatura.planoId === PLANO_GRATIS) return 'contratacao';
  const encerrada = ['expirada', 'cancelada', 'suspensa'].includes(assinatura.situacao) || !vigente(assinatura, agora);
  if (encerrada) return 'reativacao';
  return assinatura.planoId === planoId ? 'renovacao' : 'alteracao';
}

/** Período da nova vigência conforme a política configurada (PD-123). */
export function novaVigencia(operacao: OperacaoAssinatura, atual: Assinatura | null, meses: number, agora: Date = new Date()) {
  const somar = vigente(atual, agora) && atual && (operacao === 'renovacao' || operacao === 'reativacao' || operacao === 'alteracao');
  const deveSomar =
    somar && (operacao === 'alteracao' ? POLITICA_VIGENCIA.alteracaoDePlano === 'fim_do_periodo_atual' : POLITICA_VIGENCIA.renovacaoAntecipada === 'somar_ao_vencimento');
  const inicio = deveSomar && atual ? atual.vencimento : agora.toISOString();
  return { inicio, vencimento: somarMeses(inicio, meses) };
}

/** Troca de plano já iniciada no tempo: aplica o novo plano (Fase 2: servidor). */
export function aplicarMudancaVencida(a: Assinatura, agora: Date = new Date()): Assinatura {
  const m = a.mudancaProgramada;
  if (!m || new Date(m.aPartirDe).getTime() > agora.getTime()) return a;
  return { ...a, planoId: m.planoId, inicio: m.aPartirDe, vencimento: somarMeses(m.aPartirDe, m.condicoes.meses), condicoes: m.condicoes, recorrente: m.condicoes.cobranca === 'recorrente' && a.recorrente, mudancaProgramada: null };
}

export const OPERACAO_TEXTO: Record<OperacaoAssinatura, { titulo: string; acao: string }> = {
  contratacao: { titulo: 'Contratar assinatura', acao: 'Contratar' },
  renovacao: { titulo: 'Renovar assinatura', acao: 'Renovar' },
  alteracao: { titulo: 'Trocar de plano', acao: 'Trocar de plano' },
  reativacao: { titulo: 'Reativar assinatura', acao: 'Reativar' },
};

/**
 * Código "copia e cola" fictício. Não segue o padrão do PIX (que começa por 000201) e não
 * contém chave: nenhum banco aceita este texto (PROMPT 08, seção 21).
 */
export const codigoPixDemonstrativo = (codigo: string) => `DEMONSTRACAO.365TODOSANTODIA.${codigo}.SEM-VALOR.NAO-PAGAVEL`;
