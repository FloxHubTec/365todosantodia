/**
 * Planos, assinatura e pagamentos (PROMPT 08). As telas chamam este serviço; os cálculos
 * vêm de utils/comercial e os dados dos repositórios (mock na Fase 1, servidor na Fase 2).
 */
import { repositorios } from '@/adapters';
import type { NovoPagamento, ResultadoCartao } from '@/adapters/contratos';
import type { Conteudo, Jornada, MetodoPagamento, Pagamento, Plano, TipoJornada } from '@/types';
import { planosPagos, planoLibera } from '@/utils/acessoInstitucional';

export * from '@/utils/comercial';
export type { CartaoDemonstracao, NovoPagamento, PreviaCupom, ResultadoCartao } from '@/adapters/contratos';

export const listarPlanos = () => repositorios.planos.listar();
export const listarPlanosAtivos = async () => (await listarPlanos()).filter((p) => p.ativo);

export const listarPagamentos = (assinanteId: string) => repositorios.pagamentos.listar(assinanteId);
export const obterPagamento = (assinanteId: string, id: string) => repositorios.pagamentos.obter(assinanteId, id);
export const iniciarPagamento = (pedido: NovoPagamento) => repositorios.pagamentos.iniciar(pedido);
/** Prévia do cupom; o desconto de verdade é aplicado pelo servidor ao criar o pagamento. */
export const preverCupom = (planoId: string, codigo: string, metodo: MetodoPagamento) => repositorios.pagamentos.preverCupom(planoId, codigo, metodo);
export const obterCobrancaPix = (assinanteId: string, id: string) => repositorios.pagamentos.obterCobrancaPix(assinanteId, id);
export const iniciarCobrancaCartao = (assinanteId: string, id: string) => repositorios.pagamentos.iniciarCobrancaCartao(assinanteId, id);
export const simularPagamentoSandbox = (assinanteId: string, id: string) => repositorios.pagamentos.simularPagamentoSandbox(assinanteId, id);
export const listarCartoesDemonstracao = () => repositorios.pagamentos.listarCartoesDemonstracao();
/** Pagamento confirmado: avisos de renovação e cobrança que deixaram de valer saem da fila (PROMPT 11, seção 15). */
async function depoisDoPagamento(assinanteId: string, p: Pagamento) {
  if (p.situacao !== 'confirmado') return;
  const { cancelarComunicacoesIncompativeis } = await import('./relacionamento');
  await cancelarComunicacoesIncompativeis(assinanteId);
}

export async function pagarComCartao(assinanteId: string, id: string, cartao: ResultadoCartao) {
  const r = await repositorios.pagamentos.pagarComCartao(assinanteId, id, cartao);
  await depoisDoPagamento(assinanteId, r.pagamento);
  return r;
}

export async function simularRetornoPix(assinanteId: string, id: string, resultado: 'confirmado' | 'expirado') {
  const p = await repositorios.pagamentos.simularRetornoPix(assinanteId, id, resultado);
  await depoisDoPagamento(assinanteId, p);
  return p;
}

/** Confere no provedor se o PIX já caiu e devolve o pagamento atualizado. */
export async function verificarPagamento(assinanteId: string, id: string) {
  const p = await repositorios.pagamentos.verificarPagamento(assinanteId, id);
  await depoisDoPagamento(assinanteId, p);
  return p;
}
export const solicitarReembolso = (assinanteId: string, id: string, motivo: string | null) => repositorios.pagamentos.solicitarReembolso(assinanteId, id, motivo);

export const listarEventosAssinatura = (assinanteId: string) => repositorios.assinaturas.listarEventos(assinanteId);
export const cancelarAssinatura = (assinanteId: string, motivo: string | null) => repositorios.assinaturas.cancelar(assinanteId, motivo);
export const definirRenovacaoAutomatica = (assinanteId: string, ligada: boolean) => repositorios.assinaturas.definirRenovacaoAutomatica(assinanteId, ligada);

const GRUPO: Partial<Record<TipoJornada, 'travessias' | 'retiros' | 'treinamentos' | 'cursos'>> = {
  travessia: 'travessias',
  retiro: 'retiros',
  treinamento: 'treinamentos',
  serie: 'cursos',
  curso: 'cursos',
};

export interface InclusoNoPlano {
  travessias: Jornada[];
  retiros: Jornada[];
  treinamentos: Jornada[];
  cursos: Jornada[];
  /** Conteúdos e coleções liberados só para alguns planos, entre eles este. */
  exclusivos: Array<{ id: string; titulo: string }>;
}

/**
 * O que cada plano inclui, lido do acervo (`planosAutorizados`), nunca fixado no código. Assim
 * o Fortemente ou um retiro só aparecem no plano que de fato os libera (PROMPT 08, seção 17).
 */
export function inclusoNoPlano(plano: Pick<Plano, 'id'>, jornadas: Jornada[], conteudos: Conteudo[]): InclusoNoPlano {
  const resultado: InclusoNoPlano = { travessias: [], retiros: [], treinamentos: [], cursos: [], exclusivos: [] };
  for (const j of jornadas) {
    if (!planoLibera(j.planosAutorizados, plano.id)) continue;
    const grupo = GRUPO[j.tipo];
    if (grupo) resultado[grupo].push(j);
    if (planosPagos(j.planosAutorizados).length > 0) resultado.exclusivos.push({ id: j.id, titulo: j.titulo });
  }
  for (const c of conteudos) if (planosPagos(c.planosAutorizados).length > 0 && c.planosAutorizados.includes(plano.id)) resultado.exclusivos.push({ id: c.id, titulo: c.titulo });
  return resultado;
}
