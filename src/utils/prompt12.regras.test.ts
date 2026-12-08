/**
 * PROMPT 12 · Regras financeiras puras: precisão em centavos, parcelas e liquidação, transições,
 * montagem das vendas, transações distintas, contas a receber, conciliação e cupons.
 */
import { describe, expect, it } from 'vitest';
import { PARAMETROS_DEMONSTRATIVOS } from '@/config/financeiro';
import type { AjusteFinanceiro, Cupom, OcorrenciaFinanceira, Pagamento, RegistroExterno } from '@/types';
import {
  avaliarCupom,
  conciliar,
  contasAReceber,
  cronograma,
  distribuicaoDaVenda,
  mesesEntre,
  montarVendas,
  percentual,
  somar,
  tarifaEstimada,
  transicaoPermitida,
  transacoesDe,
  validarCupom,
  valorElegivelReembolso,
} from './financeiro';

const moeda = (c: number) => `R$ ${(c / 100).toFixed(2)}`;
const PLANOS = [
  { id: 'mensal', nome: 'Mensal', precoCentavos: 12000, meses: 1 },
  { id: 'anual', nome: 'Anual', precoCentavos: 144000, meses: 12 },
];

function pagamento(p: Partial<Pagamento> & Pick<Pagamento, 'id'>): Pagamento {
  const meses = p.condicoes?.meses ?? 1;
  return {
    codigo: `COD-${p.id}`,
    assinanteId: 'pessoa-1',
    operacao: 'contratacao',
    condicoes: { planoId: 'mensal', planoNome: 'Mensal', planoVersao: 1, meses, valorCentavos: p.valorCentavos ?? 12000, beneficios: [], cobranca: 'recorrente', metodo: p.metodo ?? 'pix', parcelas: p.parcelas ?? 1, regraFinanceiraVersao: 'demonstracao-1', contratadaEm: '2026-11-01T12:00:00.000Z' },
    metodo: 'pix',
    parcelas: 1,
    valorCentavos: 12000,
    situacao: 'confirmado',
    criadoEm: '2026-11-01T12:00:00.000Z',
    atualizadoEm: '2026-11-01T12:05:00.000Z',
    confirmadoEm: '2026-11-01T12:05:00.000Z',
    expiraEm: null,
    chaveIdempotencia: `chave-${p.id}`,
    cartaoFinal: null,
    motivoRecusa: null,
    reembolso: null,
    idExterno: null,
    ...p,
  };
}

const externo = (pg: Pagamento, parcela: number, mudanca: Partial<RegistroExterno> = {}): RegistroExterno => {
  const p = cronograma(pg)[parcela - 1];
  if (!p) throw new Error('parcela inexistente');
  return { id: `SIM-${pg.id}-${parcela}`, pagamentoId: pg.id, parcela, valorBrutoCentavos: p.valorCentavos, tarifaCentavos: p.tarifaEstimadaCentavos, valorLiquidoCentavos: p.liquidoEstimadoCentavos, liquidacaoPrevista: p.liquidacaoPrevista, liquidadoEm: p.liquidacaoPrevista, ...mudanca };
};

const vendaUnica = (pagamentos: Pagamento[], extra: { ocorrencias?: OcorrenciaFinanceira[]; externos?: RegistroExterno[]; ajustes?: AjusteFinanceiro[] } = {}) => {
  const vendas = montarVendas({ pagamentos, ocorrencias: extra.ocorrencias ?? [], externos: extra.externos ?? [], ajustes: extra.ajustes ?? [] });
  expect(vendas).toHaveLength(1);
  return vendas[0] as (typeof vendas)[number];
};

describe('precisão em centavos (seção 19)', () => {
  it('percentual arredonda para o centavo inteiro e recusa valor quebrado ou negativo', () => {
    expect(percentual(12000, 300)).toBe(360);
    expect(percentual(10001, 300)).toBe(300);
    expect(percentual(3333, 100)).toBe(33);
    expect(() => percentual(10.5, 300)).toThrow();
    expect(() => percentual(-1, 300)).toThrow();
  });

  it('a soma das parcelas é sempre o total, sem centavo perdido', () => {
    for (const [total, n] of [
      [30000, 3],
      [10000, 3],
      [144000, 12],
      [99999, 7],
    ] as const) {
      const parcelas = cronograma(pagamento({ id: `p-${total}-${n}`, metodo: 'cartao', parcelas: n, valorCentavos: total }));
      expect(parcelas).toHaveLength(n);
      expect(somar(parcelas.map((p) => p.valorCentavos))).toBe(total);
      expect(parcelas.every((p) => Number.isInteger(p.valorCentavos) && Number.isInteger(p.tarifaEstimadaCentavos))).toBe(true);
    }
  });

  it('a divisão prevista fecha exatamente no valor da venda e usa a regra guardada', () => {
    const d = distribuicaoDaVenda(144000, 12);
    expect(d).toMatchObject({ floxhubCentavos: 54000, casa365Centavos: 90000, valida: true, regraVersao: 'demonstracao-1' });
    expect(d.floxhubCentavos + d.casa365Centavos).toBe(144000);
    expect(distribuicaoDaVenda(40000, 12).valida).toBe(false);
    expect(distribuicaoDaVenda(0, 1).valida).toBe(false);
  });
});

describe('parcelas, tarifas e liquidação (seções 10, 12 e 16)', () => {
  it('PIX: uma parcela, tarifa fixa e liquidação no dia seguinte', () => {
    const [p] = cronograma(pagamento({ id: 'pix' }));
    expect(p).toMatchObject({ numero: 1, de: 1, valorCentavos: 12000, tarifaEstimadaCentavos: 100, liquidoEstimadoCentavos: 11900, liquidacaoPrevista: '2026-11-02' });
  });

  it('cartão parcelado: tarifa do cartão mais parcelamento, parcela n liquida em n × 30 dias', () => {
    const parcelas = cronograma(pagamento({ id: 'cartao3', metodo: 'cartao', parcelas: 3, valorCentavos: 30000 }));
    expect(parcelas.map((p) => p.tarifaEstimadaCentavos)).toEqual([400, 400, 400]);
    expect(parcelas.map((p) => p.liquidacaoPrevista)).toEqual(['2026-12-01', '2026-12-31', '2027-01-30']);
    expect(tarifaEstimada('cartao', 12000, 1, 1, PARAMETROS_DEMONSTRATIVOS)).toBe(360);
  });

  it('sem confirmação não há parcela nem tarifa', () => {
    expect(cronograma(pagamento({ id: 'aberta', situacao: 'aguardando', confirmadoEm: null }))).toEqual([]);
  });
});

describe('transições financeiras (seção 8)', () => {
  it('permite só as mudanças com sentido e recusa as incompatíveis', () => {
    expect(transicaoPermitida('aguardando', 'cancelado')).toBe(true);
    expect(transicaoPermitida('confirmado', 'reembolsado')).toBe(true);
    expect(transicaoPermitida('contestacao', 'confirmado')).toBe(true);
    expect(transicaoPermitida('recusado', 'confirmado')).toBe(false);
    expect(transicaoPermitida('expirado', 'confirmado')).toBe(false);
    expect(transicaoPermitida('confirmado', 'cancelado')).toBe(false);
    expect(transicaoPermitida('reembolsado', 'confirmado')).toBe(false);
  });
});

describe('vendas e estados (seções 5, 6 e 8)', () => {
  it('tentativas da mesma contratação formam uma venda só, sem pagamento duplicado', () => {
    const recusada = pagamento({ id: 'a1', metodo: 'cartao', situacao: 'recusado', confirmadoEm: null, vendaId: 'venda-1', criadoEm: '2026-11-01T11:00:00.000Z' });
    const aprovada = pagamento({ id: 'a2', metodo: 'cartao', vendaId: 'venda-1' });
    const v = vendaUnica([aprovada, recusada]);
    expect(v.id).toBe('venda-1');
    expect(v.cobrancas.map((c) => c.id)).toEqual(['a1', 'a2']);
    expect(v.pagamento?.id).toBe('a2');
    expect(v.valorPagoCentavos).toBe(12000);
    expect(v.estado).toBe('confirmado');
    const t = transacoesDe([v]);
    expect(t.filter((x) => x.tipo === 'pagamento')).toHaveLength(1);
    expect(t.filter((x) => x.tipo === 'cobranca')).toHaveLength(2);
  });

  it('sem pagamento, a venda leva a situação da última cobrança', () => {
    expect(vendaUnica([pagamento({ id: 'x', situacao: 'expirado', confirmadoEm: null })]).estado).toBe('expirado');
    expect(vendaUnica([pagamento({ id: 'y', situacao: 'aguardando', confirmadoEm: null })]).estado).toBe('pendente');
    expect(vendaUnica([pagamento({ id: 'z', situacao: 'cancelado', confirmadoEm: null })]).estado).toBe('cancelado');
  });

  it('liquidada só quando todas as parcelas foram liquidadas pelo provedor', () => {
    const pg = pagamento({ id: 'liq', metodo: 'cartao', parcelas: 3, valorCentavos: 30000 });
    expect(vendaUnica([pg], { externos: [externo(pg, 1), externo(pg, 2, { liquidadoEm: null })] }).estado).toBe('confirmado');
    const v = vendaUnica([pg], { externos: [externo(pg, 1), externo(pg, 2), externo(pg, 3)] });
    expect(v.estado).toBe('liquidado');
    expect(v.liquidoDefinitivo).toBe(true);
    expect(v.liquidoCentavos).toBe(30000 - 1200);
  });

  it('reembolso parcial e integral mudam a situação sem apagar o pagamento original', () => {
    const parcial = pagamento({ id: 'r1', reembolso: { solicitadaEm: '2026-11-02T10:00:00.000Z', motivo: 'Engano', situacao: 'aprovado', valorAprovadoCentavos: 6000, decididoEm: '2026-11-03T10:00:00.000Z' } });
    const v = vendaUnica([parcial]);
    expect(v.estado).toBe('reembolsado_parcial');
    expect(v.reembolsadoCentavos).toBe(6000);
    expect(v.valorPagoCentavos).toBe(12000);
    expect(transacoesDe([v]).find((t) => t.tipo === 'reembolso')).toMatchObject({ valorCentavos: 6000, sentido: 'saida' });
    const integral = pagamento({ id: 'r2', situacao: 'reembolsado', reembolso: { solicitadaEm: '2026-11-02T10:00:00.000Z', motivo: null, situacao: 'aprovado', valorAprovadoCentavos: 12000, decididoEm: '2026-11-03T10:00:00.000Z' } });
    expect(vendaUnica([integral]).estado).toBe('reembolsado_integral');
    const pedido = pagamento({ id: 'r3', reembolso: { solicitadaEm: '2026-11-02T10:00:00.000Z', motivo: null, situacao: 'em_analise' } });
    const emAnalise = vendaUnica([pedido]);
    expect(emAnalise.estado).toBe('confirmado');
    expect(emAnalise.reembolsoPendente).toBe(true);
  });

  it('estorno e contestação ficam separados, preservam a transação e retêm ou cancelam a liquidação', () => {
    const est = pagamento({ id: 'e1', metodo: 'cartao', situacao: 'estornado' });
    const ocorrenciaEstorno: OcorrenciaFinanceira = { id: 'oc1', tipo: 'estorno', pagamentoId: 'e1', assinanteId: 'pessoa-1', valorCentavos: 12000, ocorridaEm: '2026-11-01T14:00:00.000Z', motivoReportado: 'Banco', situacao: 'registrado', documentos: [], resultado: null, idExterno: null };
    const v = vendaUnica([est], { ocorrencias: [ocorrenciaEstorno] });
    expect(v.estado).toBe('estornado');
    expect(v.parcelasFinanceiras.every((p) => p.situacao === 'cancelada')).toBe(true);
    expect(v.tarifaEstimadaCentavos).toBe(0);
    expect(transacoesDe([v]).map((t) => t.tipo)).toEqual(expect.arrayContaining(['pagamento', 'estorno']));

    const con = pagamento({ id: 'c1', metodo: 'cartao', situacao: 'contestacao' });
    const chargeback: OcorrenciaFinanceira = { ...ocorrenciaEstorno, id: 'oc2', tipo: 'chargeback', pagamentoId: 'c1', situacao: 'em_contestacao' };
    const vc = vendaUnica([con], { ocorrencias: [chargeback] });
    expect(vc.estado).toBe('em_contestacao');
    expect(vc.parcelasFinanceiras[0]?.situacao).toBe('retida');
    expect(vendaUnica([con], { ocorrencias: [{ ...chargeback, situacao: 'contestado' }] }).estado).toBe('contestado');
    expect(valorElegivelReembolso(con, [chargeback])).toBe(0);
  });

  it('cada transação tem identificador único e tipo próprio', () => {
    const pg = pagamento({ id: 't1', metodo: 'cartao', parcelas: 3, valorCentavos: 30000 });
    const v = vendaUnica([pg], { externos: [externo(pg, 1)], ajustes: [{ id: 'aj', vendaId: 't1', pagamentoId: 't1', valorCentavos: -50, motivo: 'Diferença de tarifa', registradoEm: '2026-12-02T10:00:00.000Z', registradoPor: 'Equipe' }] });
    const t = transacoesDe([v]);
    expect(new Set(t.map((x) => x.id)).size).toBe(t.length);
    expect(new Set(t.map((x) => x.tipo))).toEqual(new Set(['contratacao', 'cobranca', 'pagamento', 'parcela', 'tarifa', 'liquidacao', 'ajuste']));
    expect(t.filter((x) => x.tipo === 'tarifa' && x.situacaoChave === 'registrada')).toHaveLength(1);
    expect(t.filter((x) => x.tipo === 'tarifa' && x.situacaoChave === 'estimada')).toHaveLength(2);
  });
});

describe('contas a receber (seção 12)', () => {
  it('separa confirmado, a liquidar, liquidado, retido e a previsão da recorrência', () => {
    const a = pagamento({ id: 'cr1', metodo: 'cartao', parcelas: 3, valorCentavos: 30000, vendaId: 'v-a' });
    const b = pagamento({ id: 'cr2', metodo: 'cartao', situacao: 'contestacao', vendaId: 'v-b' });
    const aberta = pagamento({ id: 'cr3', situacao: 'aguardando', confirmadoEm: null, vendaId: 'v-c' });
    const recusada = pagamento({ id: 'cr4', situacao: 'recusado', confirmadoEm: null, vendaId: 'v-d' });
    const vendas = montarVendas({
      pagamentos: [a, b, aberta, recusada],
      ocorrencias: [{ id: 'oc', tipo: 'chargeback', pagamentoId: 'cr2', assinanteId: 'pessoa-1', valorCentavos: 12000, ocorridaEm: '2026-11-03T10:00:00.000Z', motivoReportado: 'Não reconhece', situacao: 'em_contestacao', documentos: [], resultado: null, idExterno: null }],
      externos: [externo(a, 1)],
      ajustes: [],
    });
    const r = contasAReceber(vendas, 12000);
    expect(r.confirmadoCentavos).toBe(42000);
    expect(r.cobradoCentavos).toBe(54000);
    expect(r.liquidadoCentavos).toBe(9600);
    expect(r.naoLiquidadoCentavos).toBe(19200);
    expect(r.contestacaoCentavos).toBe(12000);
    expect(r.previstoRecorrenciaCentavos).toBe(12000);
    // Pela data prevista: a retida (01/12) vem antes das parcelas 2 e 3 do cartão; a parcela 1 já foi liquidada.
    expect(r.parcelasAReceber.map((p) => p.situacao)).toEqual(['retida', 'prevista', 'prevista']);
  });
});

describe('conciliação (seção 13)', () => {
  const pg = pagamento({ id: 'k1' });
  it('igual dos dois lados: conciliado; sem liquidação: pendente', () => {
    expect(conciliar(vendaUnica([pg], { externos: [externo(pg, 1)] }), null, moeda).situacao).toBe('conciliado');
    const pendente = conciliar(vendaUnica([pg], { externos: [externo(pg, 1, { liquidadoEm: null })] }), null, moeda);
    expect(pendente.situacao).toBe('pendente');
    expect(pendente.motivos[0]).toMatch(/Aguardando liquidação/);
  });

  it('mostra a diferença e o motivo, sem alterar valores', () => {
    const v = vendaUnica([pg], { externos: [externo(pg, 1, { tarifaCentavos: 150, valorLiquidoCentavos: 11850 })] });
    const c = conciliar(v, null, moeda);
    expect(c.situacao).toBe('divergencia');
    expect(c.diferencaCentavos).toBe(-50);
    expect(c.motivos.join(' ')).toMatch(/tarifa registrada R\$ 1\.50, estimada R\$ 1\.00/);
    expect(v.valorPagoCentavos).toBe(12000);
    expect(conciliar(vendaUnica([pg]), null, moeda).situacao).toBe('ausente');
  });

  it('ajuste registrado cobre a diferença e fica identificado; em análise não muda nada', () => {
    const ajuste: AjusteFinanceiro = { id: 'aj', vendaId: 'k1', pagamentoId: 'k1', valorCentavos: -50, motivo: 'Tarifa maior', registradoEm: '2026-11-03T10:00:00.000Z', registradoPor: 'Equipe' };
    const c = conciliar(vendaUnica([pg], { externos: [externo(pg, 1, { tarifaCentavos: 150, valorLiquidoCentavos: 11850 })], ajustes: [ajuste] }), null, moeda);
    expect(c.situacao).toBe('conciliado');
    expect(c.motivos.join(' ')).toMatch(/coberta por ajuste/);
    const analise = conciliar(vendaUnica([pg]), { vendaId: 'k1', situacao: 'em_analise', observacao: 'Conferindo', em: '2026-11-04T10:00:00.000Z', por: 'Equipe' }, moeda);
    expect(analise.situacao).toBe('em_analise');
    expect(analise.motivos.join(' ')).toMatch(/não tem registro/);
  });
});

describe('cupons (seção 17)', () => {
  const cupom = (c: Partial<Cupom>): Cupom => ({ id: 'c', codigo: 'TESTE10', descricao: 'Cupom de teste', tipo: 'percentual', valor: 1000, vigenciaInicio: '2027-01-01', vigenciaFim: '2027-01-31', planosElegiveis: ['mensal'], limiteUsos: null, limitePorPessoa: 1, status: 'rascunho', versao: 1, atualizadoEm: '', atualizadoPor: '', ...c });

  it('calcula desconto, valor final e divisão; abaixo da regra é incompatível', () => {
    expect(avaliarCupom(cupom({}), PLANOS[0] as (typeof PLANOS)[number])).toMatchObject({ descontoCentavos: 1200, finalCentavos: 10800, compativel: true });
    const anual70 = avaliarCupom(cupom({ valor: 7000 }), PLANOS[1] as (typeof PLANOS)[number]);
    expect(anual70).toMatchObject({ finalCentavos: 43200, compativel: false });
    expect(avaliarCupom(cupom({ tipo: 'valor', valor: 99999 }), PLANOS[0] as (typeof PLANOS)[number]).finalCentavos).toBe(0);
  });

  it('salvar valida código, descrição e vigência; ativar exige compatibilidade em cada plano', () => {
    expect(validarCupom(cupom({ codigo: 'ab' }), PLANOS, [], false).map((e) => e.campo)).toContain('codigo');
    expect(validarCupom(cupom({}), PLANOS, [cupom({ id: 'outro' })], false).map((e) => e.texto)).toContain('Já existe um cupom com este código.');
    expect(validarCupom(cupom({ vigenciaInicio: '2027-02-01' }), PLANOS, [], false).map((e) => e.campo)).toContain('vigencia');
    expect(validarCupom(cupom({ valor: 7000, planosElegiveis: ['anual'] }), PLANOS, [], false)).toEqual([]);
    expect(validarCupom(cupom({ valor: 7000, planosElegiveis: ['anual'] }), PLANOS, [], true).map((e) => e.texto).join(' ')).toMatch(/No plano Anual, o valor final não cobre a regra financeira/);
    expect(validarCupom(cupom({ planosElegiveis: [] }), PLANOS, [], true).map((e) => e.campo)).toContain('planos');
  });
});

describe('séries mensais (seção 4)', () => {
  it('lista os meses civis do período, inclusive na virada do ano, recortando as pontas no período', () => {
    const meses = mesesEntre('2026-11-15', '2027-02-03');
    expect(meses.map((m) => m.chave)).toEqual(['2026-11', '2026-12', '2027-01', '2027-02']);
    expect(meses[0]).toEqual({ chave: '2026-11', de: '2026-11-15', ate: '2026-11-30' });
    expect(meses[1]).toEqual({ chave: '2026-12', de: '2026-12-01', ate: '2026-12-31' });
    expect(meses[3]).toEqual({ chave: '2027-02', de: '2027-02-01', ate: '2027-02-03' });
  });
});
