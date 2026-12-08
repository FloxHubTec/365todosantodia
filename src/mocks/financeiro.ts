/**
 * Registros financeiros de demonstração (PROMPT 12). Representam o que o provedor informaria:
 * um estorno, duas contestações e três diferenças de conciliação. Fictícios, sem dado de cartão.
 * Cupons são exemplos de estrutura, nunca descontos comerciais definitivos.
 */
import type { Cupom, HistoricoFinanceiro, OcorrenciaFinanceira } from '@/types';
import { assinantes, idPagamentoDemo, IDS, pagamentos } from './dados';

const assinanteDe = (i: number) => assinantes[i]?.id ?? '';
const confirmadoDe = (i: number, n: number) => pagamentos.find((p) => p.id === idPagamentoDemo(i, n))?.confirmadoEm ?? '2026-11-01T12:00:00.000Z';
const depois = (iso: string, minutos: number) => new Date(new Date(iso).getTime() + minutos * 60_000).toISOString();

export const ocorrenciasSemente: OcorrenciaFinanceira[] = [
  {
    id: 'oc-estorno-joao',
    tipo: 'estorno',
    pagamentoId: idPagamentoDemo(3, 7),
    assinanteId: assinanteDe(3),
    valorCentavos: 12000,
    ocorridaEm: depois(confirmadoDe(3, 7), 120),
    motivoReportado: 'Transação cancelada pelo banco emissor antes da liquidação',
    situacao: 'registrado',
    documentos: [],
    resultado: null,
    idExterno: null,
  },
  {
    id: 'oc-chargeback-francisco',
    tipo: 'chargeback',
    pagamentoId: idPagamentoDemo(7, 1),
    assinanteId: assinanteDe(7),
    valorCentavos: 12000,
    ocorridaEm: '2026-12-02T16:00:00.000Z',
    motivoReportado: 'Titular do cartão não reconhece a compra',
    situacao: 'em_contestacao',
    documentos: [],
    resultado: null,
    idExterno: null,
  },
  {
    id: 'oc-chargeback-carlos',
    tipo: 'chargeback',
    pagamentoId: idPagamentoDemo(13, 2),
    assinanteId: assinanteDe(13),
    valorCentavos: 12000,
    ocorridaEm: '2026-12-01T12:00:00.000Z',
    motivoReportado: 'Titular informa que não reconhece o serviço',
    situacao: 'contestado',
    documentos: ['Registro de acessos ao aplicativo no período', 'Aceite dos termos na contratação'],
    resultado: null,
    idExterno: null,
  },
];

/** Diferenças do provedor simulado, por cobrança: só a primeira parcela é afetada. */
export const divergenciasSemente: Record<string, { tarifaCentavos?: number; valorBrutoCentavos?: number; ausente?: true }> = {
  // Luzia: o provedor registrou tarifa maior que a estimada.
  [idPagamentoDemo(6, 1)]: { tarifaCentavos: 150 },
  // Lúcia: o provedor não tem registro desta cobrança.
  [idPagamentoDemo(16, 1)]: { ausente: true },
  // Marta: valor informado pelo provedor diferente do registrado.
  [idPagamentoDemo(20, 1)]: { valorBrutoCentavos: 143900 },
};

const EM = '2026-12-01T12:00:00.000Z';
const POR = 'Configuração inicial da demonstração';

export const cuponsSemente: Cupom[] = [
  { id: 'cupom-boasvindas10', codigo: 'BOASVINDAS10', descricao: 'Exemplo da demonstração: 10% na primeira contratação.', tipo: 'percentual', valor: 1000, vigenciaInicio: '2027-01-01', vigenciaFim: '2027-03-31', planosElegiveis: [IDS.planoMensal, IDS.planoTrimestral], limiteUsos: 200, limitePorPessoa: 1, status: 'rascunho', versao: 1, atualizadoEm: EM, atualizadoPor: POR },
  { id: 'cupom-retorno20', codigo: 'RETORNO20', descricao: 'Exemplo da demonstração: R$ 20,00 para quem volta ao plano mensal.', tipo: 'valor', valor: 2000, vigenciaInicio: '2026-12-01', vigenciaFim: '2027-01-31', planosElegiveis: [IDS.planoMensal], limiteUsos: null, limitePorPessoa: 1, status: 'pausado', versao: 2, atualizadoEm: EM, atualizadoPor: POR },
  { id: 'cupom-anual70', codigo: 'ANUAL70', descricao: 'Exemplo de cupom incompatível: o valor final não cobre a regra financeira.', tipo: 'percentual', valor: 7000, vigenciaInicio: '2027-01-01', vigenciaFim: '2027-01-31', planosElegiveis: [IDS.planoAnual], limiteUsos: 50, limitePorPessoa: 1, status: 'rascunho', versao: 1, atualizadoEm: EM, atualizadoPor: POR },
];

/** Histórico dos casos de semente, para a ficha mostrar quem fez o quê. */
export const historicoSemente: HistoricoFinanceiro[] = [
  { id: 'hf-reembolso-raimundo-pedido', em: '2026-12-02T10:00:00.000Z', por: 'Assinante pelo aplicativo', acao: 'reembolso_solicitado', alvoId: idPagamentoDemo(17, 2), de: null, para: 'em_analise', detalhe: 'Pedido de reembolso registrado.' },
  { id: 'hf-reembolso-raimundo-decisao', em: '2026-12-03T13:30:00.000Z', por: 'Operação FloxHub', acao: 'reembolso_aprovado', alvoId: idPagamentoDemo(17, 2), de: 'em_analise', para: 'aprovado', detalhe: 'Parcial: R$ 60,00 de R$ 120,00. Devolução proporcional aos dias sem acesso, conforme registro técnico. Registrado em simulação; nenhuma devolução real.' },
  { id: 'hf-reembolso-sebastiao', em: '2026-12-02T14:20:00.000Z', por: 'Assinante pelo aplicativo', acao: 'reembolso_solicitado', alvoId: idPagamentoDemo(15, 1), de: null, para: 'em_analise', detalhe: 'Pedido de reembolso registrado.' },
  { id: 'hf-cancelamento-cecilia', em: depois(pagamentos.find((p) => p.id === idPagamentoDemo(18, 5))?.criadoEm ?? EM, 40), por: 'Operação FloxHub', acao: 'cobranca_cancelada', alvoId: idPagamentoDemo(18, 5), de: 'aguardando', para: 'cancelado', detalhe: 'A pessoa pediu para cancelar o PIX e decidir a reativação depois.' },
  ...ocorrenciasSemente.map((o): HistoricoFinanceiro => ({ id: `hf-${o.id}`, em: o.ocorridaEm, por: 'Provedor de pagamento (simulado)', acao: 'ocorrencia_registrada', alvoId: o.pagamentoId, de: 'confirmado', para: o.tipo === 'estorno' ? 'estornado' : 'contestacao', detalhe: o.motivoReportado })),
];
