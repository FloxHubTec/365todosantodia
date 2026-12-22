/**
 * PROMPT 13 · Regras puras do split: remuneração fixa da FloxHub por mês contratado, parcelas com
 * arredondamento, viabilidade, versões da regra, tarifas por modalidade, extrato com saldo
 * acumulado, carteiras, bloqueios por reembolso e estorno, saques, recebimentos, conciliação e
 * simulador. Tudo em centavos inteiros.
 */
import { describe, expect, it } from 'vitest';
import { PARAMETROS_ASAAS, PARAMETROS_DEMONSTRATIVOS } from '@/config/financeiro';
import { LIMITES_SAQUE, REGRA_SPLIT_INICIAL } from '@/config/split';
import type { AjusteFinanceiro, OcorrenciaFinanceira, Pagamento, RegistroExterno, RegraSplit, ResponsabilidadeTarifas, Saque } from '@/types';
import { cronograma, montarVendas } from './financeiro';
import {
  antecipacaoEstimada,
  atribuirTarifas,
  avaliarViabilidade,
  carteiraDe,
  conciliarSplit,
  distribuirVenda,
  encadearRegras,
  fechamentoDaVenda,
  fechamentoPorMes,
  impostoDaRegra,
  lancamentosDe,
  recebimentosFuturos,
  regraVigenteEm,
  remuneracaoFloxhub,
  repartirParcelas,
  simularSplit,
  situacaoRegra,
  tarifasPorTipo,
  situacaoSaqueEm,
  validarNovaRegra,
  validarSaque,
  type DistribuicaoSplit,
  type NovaRegra,
} from './split';

const CONFIRMADO = '2026-11-01T12:05:00.000Z';

function pg(id: string, o: { valor?: number; meses?: number; metodo?: 'pix' | 'cartao'; parcelas?: number; versao?: string; extra?: Partial<Pagamento> } = {}): Pagamento {
  const valor = o.valor ?? 12000;
  const meses = o.meses ?? 1;
  const metodo = o.metodo ?? 'pix';
  const parcelas = metodo === 'pix' ? 1 : (o.parcelas ?? 1);
  return {
    id,
    codigo: `COD-${id}`,
    assinanteId: 'pessoa-1',
    operacao: 'contratacao',
    condicoes: { planoId: `plano-${meses}`, planoNome: `Plano de ${meses} meses`, planoVersao: 1, meses, valorCentavos: valor, beneficios: [], cobranca: meses === 1 ? 'recorrente' : 'unica', metodo, parcelas, regraFinanceiraVersao: o.versao ?? REGRA_SPLIT_INICIAL.versao, contratadaEm: '2026-11-01T12:00:00.000Z' },
    metodo,
    parcelas,
    valorCentavos: valor,
    situacao: 'confirmado',
    criadoEm: '2026-11-01T12:00:00.000Z',
    atualizadoEm: CONFIRMADO,
    confirmadoEm: CONFIRMADO,
    expiraEm: null,
    chaveIdempotencia: `chave-${id}`,
    cartaoFinal: null,
    motivoRecusa: null,
    reembolso: null,
    idExterno: null,
    ...o.extra,
  };
}

/** Registro do provedor (simulado) igual ao previsto, com mudanças opcionais. */
const externo = (p: Pagamento, parcela: number, mudanca: Partial<RegistroExterno> = {}): RegistroExterno => {
  const c = cronograma(p)[parcela - 1];
  if (!c) throw new Error('parcela inexistente');
  return { id: `SIM-${p.id}-${parcela}`, pagamentoId: p.id, parcela, valorBrutoCentavos: c.valorCentavos, tarifaCentavos: c.tarifaEstimadaCentavos, valorLiquidoCentavos: c.liquidoEstimadoCentavos, liquidacaoPrevista: c.liquidacaoPrevista, liquidadoEm: c.liquidacaoPrevista, ...mudanca };
};

const liquidarTudo = (p: Pagamento) => cronograma(p).map((c) => externo(p, c.numero));

interface Extra {
  ocorrencias?: OcorrenciaFinanceira[];
  externos?: RegistroExterno[];
  ajustes?: AjusteFinanceiro[];
}

function distribuir(pagamentos: Pagamento[], extra: Extra = {}, regras: RegraSplit[] = [REGRA_SPLIT_INICIAL]): DistribuicaoSplit[] {
  const vendas = montarVendas({ pagamentos, ocorrencias: extra.ocorrencias ?? [], externos: extra.externos ?? [], ajustes: extra.ajustes ?? [], regras });
  return vendas.map((v) => distribuirVenda(v, regras)).filter((d): d is DistribuicaoSplit => d !== null);
}

function uma(pagamentos: Pagamento[], extra: Extra = {}, regras?: RegraSplit[]): DistribuicaoSplit {
  const lista = distribuir(pagamentos, extra, regras);
  expect(lista).toHaveLength(1);
  return lista[0] as DistribuicaoSplit;
}

const comTarifas = (tarifas: Partial<ResponsabilidadeTarifas>, extra: Partial<RegraSplit> = {}): RegraSplit => ({ ...REGRA_SPLIT_INICIAL, ...extra, tarifas: { ...REGRA_SPLIT_INICIAL.tarifas, ...tarifas } });

const saque = (id: string, b: Saque['beneficiarioId'], valor: number, em: string, situacao: Saque['situacao']): Saque => ({
  id,
  codigo: `SQ-${id}`,
  beneficiarioId: b,
  valorCentavos: valor,
  contaDestinoId: 'conta',
  contaDestinoDescricao: 'Conta de demonstração',
  situacao,
  solicitadoEm: em,
  solicitadoPor: 'Teste',
  chaveIdempotencia: `chave-${id}`,
  concluidoEm: situacao === 'concluido' ? em : null,
  historico: [],
});

describe('Remuneração da FloxHub por mês contratado (seção 2)', () => {
  it.each([
    ['mensal', 12000, 1, 4500, 7500],
    ['trimestral', 30000, 3, 13500, 16500],
    ['semestral', 66000, 6, 27000, 39000],
    ['anual', 144000, 12, 54000, 90000],
  ])('plano %s: R$ 45,00 por mês e o restante para o 365', (_nome, valor, meses, floxhub, casa365) => {
    expect(remuneracaoFloxhub(meses, REGRA_SPLIT_INICIAL)).toBe(floxhub);
    const d = uma([pg('venda', { valor, meses })]);
    expect(d.floxhubBrutoCentavos).toBe(floxhub);
    expect(d.casa365BrutoCentavos).toBe(casa365);
    expect(d.floxhubBrutoCentavos + d.casa365BrutoCentavos).toBe(valor);
    expect(d.situacao).toBe('prevista');
  });

  it('nunca é percentual: o mesmo plano com outro preço mantém a parte da FloxHub', () => {
    expect(uma([pg('a', { valor: 30000, meses: 3 })]).floxhubBrutoCentavos).toBe(uma([pg('b', { valor: 45000, meses: 3 })]).floxhubBrutoCentavos);
  });
});

describe('Parcelas e arredondamento (seções 8 e 9)', () => {
  it('cartão parcelado reparte a FloxHub na proporção de cada parcela', () => {
    const d = uma([pg('cartao', { valor: 144000, meses: 12, metodo: 'cartao', parcelas: 12 })]);
    expect(d.parcelasSplit).toHaveLength(12);
    for (const p of d.parcelasSplit) {
      expect(p.floxhubCentavos).toBe(4500);
      expect(p.casa365Centavos).toBe(7500);
    }
  });

  it('a diferença do arredondamento fica na última parcela e a soma fecha no total', () => {
    expect(repartirParcelas([3334, 3333, 3333], 4500)).toEqual([
      { floxhub: 1500, casa365: 1834 },
      { floxhub: 1500, casa365: 1833 },
      { floxhub: 1500, casa365: 1833 },
    ]);
    for (const total of [9999, 10000, 13501, 30001, 144007]) {
      for (const n of [1, 2, 3, 7, 12]) {
        const valores = Array.from({ length: n }, (_, i) => (i === n - 1 ? total - Math.floor(total / n) * (n - 1) : Math.floor(total / n)));
        const floxhub = Math.min(4500 * 3, total);
        const partes = repartirParcelas(valores, floxhub);
        expect(partes.reduce((t, p) => t + p.floxhub, 0)).toBe(floxhub);
        expect(partes.reduce((t, p) => t + p.floxhub + p.casa365, 0)).toBe(total);
        for (const p of partes) {
          expect(Number.isInteger(p.floxhub) && Number.isInteger(p.casa365)).toBe(true);
          expect(p.casa365).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });
});

describe('Viabilidade, descontos e valor insuficiente (seção 4)', () => {
  const regra = REGRA_SPLIT_INICIAL;

  it('desconto reduz só a parte do 365 e não altera a remuneração', () => {
    const v = avaliarViabilidade({ valorCentavos: 30000, meses: 3, descontoCentavos: 5000, tarifasCentavos: 0, regra });
    expect(v.finalCentavos).toBe(25000);
    expect(v.floxhubCentavos).toBe(13500);
    expect(v.casa365Centavos).toBe(11500);
    expect(v.compativel).toBe(true);
    expect(v.alertas.map((a) => a.tipo)).toEqual(['desconto']);
  });

  it('valor que não cobre a remuneração é sinalizado e nunca reduz a parte da FloxHub', () => {
    const v = avaliarViabilidade({ valorCentavos: 10000, meses: 3, descontoCentavos: 0, tarifasCentavos: 0, regra });
    expect(v.compativel).toBe(false);
    expect(v.floxhubCentavos).toBe(13500);
    expect(v.casa365Centavos).toBe(0);
    expect(v.alertas[0]?.tipo).toBe('insuficiente');
  });

  it('tarifas que consomem a margem geram alerta', () => {
    const v = avaliarViabilidade({ valorCentavos: 13600, meses: 3, descontoCentavos: 0, tarifasCentavos: 200, regra });
    expect(v.alertas.map((a) => a.tipo)).toEqual(['tarifas']);
    expect(v.compativel).toBe(false);
  });

  it('valor ou duração inválidos e desconto maior que o valor', () => {
    expect(avaliarViabilidade({ valorCentavos: 0, meses: 1, descontoCentavos: 0, tarifasCentavos: 0, regra }).alertas.map((a) => a.tipo)).toContain('valor');
    expect(avaliarViabilidade({ valorCentavos: 12000, meses: 1, descontoCentavos: 20000, tarifasCentavos: 0, regra }).alertas.map((a) => a.tipo)).toContain('desconto');
  });

  it('venda confirmada abaixo da remuneração fica incompatível e com valores bloqueados', () => {
    const d = uma([pg('baixa', { valor: 4000, meses: 1 })], { externos: liquidarTudo(pg('baixa', { valor: 4000, meses: 1 })) });
    expect(d.situacao).toBe('incompativel');
    expect(d.viabilidade.compativel).toBe(false);
    const l = lancamentosDe('floxhub', [d], []);
    expect(l.filter((x) => x.tipo === 'repasse').every((x) => x.status === 'bloqueado' && !x.afetaSaldo)).toBe(true);
    expect(carteiraDe('floxhub', l).disponivelCentavos).toBe(0);
  });
});

describe('Versões da regra (seção 3)', () => {
  const nova = (n: Partial<NovaRegra> = {}): NovaRegra => ({ versao: '2027', valorMesFloxhubCentavos: 5000, vigenteDesde: '2027-01-01', tarifas: REGRA_SPLIT_INICIAL.tarifas, observacao: 'Reajuste contratual de demonstração', ...n });
  const HOJE = '2026-12-05';
  const regraNova: RegraSplit = { ...nova(), vigenteAte: null, criadaEm: '2026-12-05T12:00:00.000Z', criadaPor: 'Teste' };

  it('aceita uma versão futura bem preenchida', () => {
    expect(validarNovaRegra(nova(), [REGRA_SPLIT_INICIAL], HOJE)).toEqual([]);
  });

  it('recusa versão retroativa, repetida, sem valor, rateio fora da faixa e sem motivo', () => {
    const campos = (n: NovaRegra) => validarNovaRegra(n, [REGRA_SPLIT_INICIAL], HOJE).map((f) => f.campo);
    expect(campos(nova({ vigenteDesde: HOJE }))).toEqual(['vigencia']);
    expect(campos(nova({ vigenteDesde: '2026-06-01' }))).toEqual(['vigencia']);
    expect(campos(nova({ versao: REGRA_SPLIT_INICIAL.versao }))).toEqual(['versao']);
    expect(campos(nova({ versao: 'Versão Nova' }))).toEqual(['versao']);
    expect(campos(nova({ valorMesFloxhubCentavos: 0 }))).toEqual(['valor']);
    expect(campos(nova({ valorMesFloxhubCentavos: 45.5 }))).toEqual(['valor']);
    expect(campos(nova({ tarifas: { ...REGRA_SPLIT_INICIAL.tarifas, rateioFloxhubBp: 10001 } }))).toEqual(['tarifas']);
    expect(campos(nova({ observacao: 'curto' }))).toEqual(['observacao']);
    expect(validarNovaRegra(nova({ versao: '3', vigenteDesde: '2026-12-31' }), [REGRA_SPLIT_INICIAL, regraNova], HOJE).map((f) => f.campo)).toEqual(['vigencia']);
  });

  it('encadeia: a anterior termina no dia antes da nova e cada data tem uma única versão vigente', () => {
    const regras = encadearRegras([REGRA_SPLIT_INICIAL], regraNova);
    expect(regras.find((r) => r.versao === REGRA_SPLIT_INICIAL.versao)?.vigenteAte).toBe('2026-12-31');
    expect(regras.find((r) => r.versao === '2027')?.vigenteAte).toBeNull();
    expect(regraVigenteEm(regras, '2026-12-31').versao).toBe(REGRA_SPLIT_INICIAL.versao);
    expect(regraVigenteEm(regras, '2027-01-01').versao).toBe('2027');
    expect(situacaoRegra(regraNova, regras, HOJE)).toBe('programada');
    expect(situacaoRegra(REGRA_SPLIT_INICIAL, regras, HOJE)).toBe('vigente');
    expect(situacaoRegra(REGRA_SPLIT_INICIAL, regras, '2027-02-01')).toBe('encerrada');
  });

  it('cada venda usa a versão guardada nela; versão desconhecida é sinalizada', () => {
    const regras = encadearRegras([REGRA_SPLIT_INICIAL], regraNova);
    const antiga = uma([pg('antiga')], {}, regras);
    const nova2027 = uma([pg('nova', { versao: '2027' })], {}, regras);
    expect(antiga.regra.versao).toBe(REGRA_SPLIT_INICIAL.versao);
    expect(antiga.floxhubBrutoCentavos).toBe(4500);
    expect(nova2027.floxhubBrutoCentavos).toBe(5000);
    const perdida = uma([pg('perdida', { versao: 'inexistente' })], {}, regras);
    expect(perdida.regraEncontrada).toBe(false);
    expect(conciliarSplit(perdida, [], '2026-12-05').divergencias.join(' ')).toContain('inexistente');
  });
});

describe('Sem distribuição duplicada (seção 10)', () => {
  it('tentativa recusada e cobrança confirmada da mesma venda geram uma única distribuição', () => {
    const recusada = pg('tentativa-1', { extra: { vendaId: 'venda-x', situacao: 'recusado', confirmadoEm: null, criadoEm: '2026-11-01T11:00:00.000Z' } });
    const confirmada = pg('tentativa-2', { extra: { vendaId: 'venda-x' } });
    const d = uma([recusada, confirmada]);
    expect(d.parcelasSplit.map((p) => p.pagamentoId)).toEqual(['tentativa-2']);
    expect(d.floxhubBrutoCentavos + d.casa365BrutoCentavos).toBe(12000);
  });

  it('renovações são vendas próprias, cada uma com a sua remuneração', () => {
    const lista = distribuir([pg('mes-1'), pg('mes-2', { extra: { operacao: 'renovacao', criadoEm: '2026-12-01T12:00:00.000Z', confirmadoEm: '2026-12-01T12:05:00.000Z' } })]);
    expect(lista).toHaveLength(2);
    expect(lista.map((d) => d.floxhubBrutoCentavos)).toEqual([4500, 4500]);
  });

  it('cada parcela gera um repasse por empresa, com identificadores únicos', () => {
    const p = pg('c3', { valor: 30000, meses: 3, metodo: 'cartao', parcelas: 3 });
    const d = uma([p]);
    for (const b of ['floxhub', 'casa365'] as const) {
      const l = lancamentosDe(b, [d, d].slice(0, 1), []);
      expect(l.filter((x) => x.tipo === 'repasse')).toHaveLength(3);
      expect(new Set(l.map((x) => x.id)).size).toBe(l.length);
    }
  });

  it('venda recusada ou expirada sem pagamento não tem distribuição', () => {
    expect(distribuir([pg('r', { extra: { situacao: 'recusado', confirmadoEm: null } })])).toEqual([]);
  });
});

describe('Responsabilidade pelas tarifas (seção 11)', () => {
  const porTipo = { cartao: 300, parcelamento: 100 };
  const base = REGRA_SPLIT_INICIAL.tarifas;

  it.each<[string, Partial<ResponsabilidadeTarifas>, { floxhub: number; casa365: number; semResponsavel: number }]>([
    ['a definir', { modalidade: 'a_definir' }, { floxhub: 0, casa365: 0, semResponsavel: 400 }],
    ['uma empresa', { modalidade: 'unica', responsavel: 'casa365' }, { floxhub: 0, casa365: 400, semResponsavel: 0 }],
    ['rateio de 25%', { modalidade: 'rateio', rateioFloxhubBp: 2500 }, { floxhub: 100, casa365: 300, semResponsavel: 0 }],
    ['por forma de pagamento', { modalidade: 'por_forma', porForma: { pix: 'floxhub', cartao: 'casa365' } }, { floxhub: 0, casa365: 400, semResponsavel: 0 }],
    ['por tipo, com tipo sem responsável', { modalidade: 'por_tipo', porTipo: { cartao: 'floxhub' } }, { floxhub: 300, casa365: 0, semResponsavel: 100 }],
  ])('%s', (_nome, r, esperado) => {
    const a = atribuirTarifas(porTipo, 'cartao', { ...base, ...r });
    expect(a).toEqual({ total: 400, ...esperado });
    expect(a.floxhub + a.casa365 + a.semResponsavel).toBe(a.total);
  });

  it('com responsável definido, a tarifa sai do líquido de quem arca', () => {
    const regra = comTarifas({ modalidade: 'unica', responsavel: 'casa365' });
    const d = uma([pg('pix')], {}, [regra]);
    expect(d.tarifas).toEqual({ total: 100, floxhub: 0, casa365: 100, semResponsavel: 0 });
    expect(d.liquidoFloxhubCentavos).toBe(4500);
    expect(d.liquido365Centavos).toBe(7400);
  });
});

describe('Extrato e carteiras (seções 15 e 16)', () => {
  const p = pg('pix-liquidado');
  const d = uma([p], { externos: liquidarTudo(p) });

  it('saldo vem só dos lançamentos e a tarifa sem responsável fica reservada nas duas carteiras', () => {
    expect(d.situacao).toBe('concluida');
    const flox = carteiraDe('floxhub', lancamentosDe('floxhub', [d], []));
    expect(flox).toMatchObject({ disponivelCentavos: 4400, liquidadoCentavos: 4500, tarifasReservadasCentavos: 100, bloqueadoCentavos: 100, aReceberCentavos: 0 });
    const casa = carteiraDe('casa365', lancamentosDe('casa365', [d], []));
    expect(casa).toMatchObject({ disponivelCentavos: 7400, liquidadoCentavos: 7500, tarifasReservadasCentavos: 100 });
  });

  it('saldo acumulado considera saques ativos e ignora recusados; uma empresa nunca vê a outra', () => {
    const saques = [saque('1', 'floxhub', 4000, '2026-11-10T14:00:00.000Z', 'concluido'), saque('2', 'floxhub', 300, '2026-11-11T14:00:00.000Z', 'recusado'), saque('3', 'casa365', 1000, '2026-11-10T14:00:00.000Z', 'concluido')];
    const l = lancamentosDe('floxhub', [d], saques);
    expect(l.every((x) => x.beneficiario === 'floxhub')).toBe(true);
    expect(l.filter((x) => x.tipo === 'saque')).toHaveLength(2);
    const saldos = l.filter((x) => x.afetaSaldo).map((x) => x.saldoCentavos);
    expect(saldos).toEqual([4500, 4400, 400]);
    const c = carteiraDe('floxhub', l);
    expect(c).toMatchObject({ disponivelCentavos: 400, transferidoCentavos: 4000, emProcessamentoCentavos: 0 });
    expect(c.disponivelCentavos).toBe(l.filter((x) => x.afetaSaldo).at(-1)?.saldoCentavos);
  });

  it('parcelas a liquidar entram em "a receber" e batem com os recebimentos futuros', () => {
    const c3 = pg('c3', { valor: 30000, meses: 3, metodo: 'cartao', parcelas: 3 });
    const dc = uma([c3]);
    for (const b of ['floxhub', 'casa365'] as const) {
      const carteira = carteiraDe(b, lancamentosDe(b, [dc], []));
      const futuros = recebimentosFuturos(b, [dc]);
      expect(futuros).toHaveLength(3);
      expect(carteira.aReceberCentavos).toBe(futuros.reduce((t, r) => t + r.liquidoPrevistoCentavos, 0));
      expect(carteira.disponivelCentavos).toBe(0);
    }
    expect(recebimentosFuturos('floxhub', [dc]).reduce((t, r) => t + r.previstoCentavos, 0)).toBe(13500);
    const ant = antecipacaoEstimada(recebimentosFuturos('casa365', [dc]), PARAMETROS_DEMONSTRATIVOS);
    expect(ant.quantidade).toBe(3);
    expect(ant.tarifaDefinida).toBe(false);
    expect(ant.liquidoEstimadoCentavos).toBe(ant.elegivelCentavos);
  });
});

describe('Faixas de tarifa do cartão do Asaas', () => {
  it.each([
    [1, 348],
    [3, 398],
    [10, 448],
    [18, 478],
  ])('com %i parcela(s), a tarifa do cartão é %i centavos em R$ 100,00', (parcelas, esperado) => {
    expect(tarifasPorTipo('cartao', 10000, 1, parcelas, PARAMETROS_ASAAS).cartao).toBe(esperado);
  });

  it('sem faixas configuradas continua somando cartão e parcelamento', () => {
    const t = tarifasPorTipo('cartao', 10000, 1, 3, PARAMETROS_DEMONSTRATIVOS);
    expect(t.cartao).toBe(300);
    expect(t.parcelamento).toBe(100);
  });
});

describe('Imposto da 365 e reserva para reembolso', () => {
  const comParametros = (parametros: RegraSplit['parametros']): RegraSplit => ({ ...REGRA_SPLIT_INICIAL, parametros });

  it('desconta 6% do bruto só da parte do 365, sem tocar na FloxHub', () => {
    const d = uma([pg('com-imposto')], {}, [comParametros({ impostoPercentualBp: 600, reservaReembolsoDias: 0 })]);
    expect(impostoDaRegra(d.regra, 12000)).toBe(720);
    expect(d.floxhubBrutoCentavos).toBe(4500);
    expect(d.casa365BrutoCentavos).toBe(7500);
    expect(d.impostoCentavos).toBe(720);
    expect(d.liquidoFloxhubCentavos).toBe(4500);
    expect(d.liquido365Centavos).toBe(6780);
    expect(carteiraDe('casa365', lancamentosDe('casa365', [d], [])).impostosCentavos).toBe(720);
  });

  it('sem parâmetro a regra antiga continua valendo: imposto zero', () => {
    const d = uma([pg('sem-imposto')]);
    expect(d.impostoCentavos).toBe(0);
    expect(d.liquido365Centavos).toBe(7500);
  });

  it('reserva o repasse liquidado por 7 dias contados da compra', () => {
    const p = pg('pix-reserva');
    const d = uma([p], { externos: liquidarTudo(p) }, [comParametros({ impostoPercentualBp: 0, reservaReembolsoDias: 7 })]);
    expect(d.referencia).toBe('2026-11-01');
    const antes = lancamentosDe('casa365', [d], [], { hoje: '2026-11-05' });
    expect(antes.filter((x) => x.tipo === 'repasse').every((x) => x.status === 'reservado' && x.liberadoEm === '2026-11-08')).toBe(true);
    expect(carteiraDe('casa365', antes)).toMatchObject({ disponivelCentavos: 0, reservadoPrazoCentavos: 7500 });
    const noDia = lancamentosDe('casa365', [d], [], { hoje: '2026-11-08' });
    expect(carteiraDe('casa365', noDia)).toMatchObject({ disponivelCentavos: 7400, reservadoPrazoCentavos: 0 });
  });
});

describe('Reembolsos, estornos e contestações reservam a venda (seções 13 e 14)', () => {
  const liquidada = (reembolso: Pagamento['reembolso']) => {
    const p = pg('pix-r', { extra: { reembolso } });
    return uma([p], { externos: liquidarTudo(p) });
  };

  it.each<[string, Pagamento['reembolso']]>([
    ['pedido em análise', { solicitadaEm: '2026-11-05T12:00:00.000Z', motivo: null, situacao: 'em_analise', valorSolicitadoCentavos: null }],
    ['reembolso aprovado', { solicitadaEm: '2026-11-05T12:00:00.000Z', motivo: null, situacao: 'aprovado', valorAprovadoCentavos: 6000, decididoEm: '2026-11-06T12:00:00.000Z' }],
  ])('%s: valores retidos e fora do saldo', (_nome, reembolso) => {
    const d = liquidada(reembolso);
    expect(d.situacao).toBe('bloqueada');
    const l = lancamentosDe('floxhub', [d], []);
    expect(l.filter((x) => x.tipo === 'repasse').every((x) => x.status === 'bloqueado' && !x.afetaSaldo)).toBe(true);
    expect(carteiraDe('floxhub', l)).toMatchObject({ disponivelCentavos: 0, bloqueadoCentavos: 4500 });
  });

  it('reembolso recusado não retém a venda', () => {
    expect(liquidada({ solicitadaEm: '2026-11-05T12:00:00.000Z', motivo: null, situacao: 'recusado', decididoEm: '2026-11-06T12:00:00.000Z' }).situacao).toBe('concluida');
  });

  const ocorrencia = (o: Partial<OcorrenciaFinanceira>): OcorrenciaFinanceira => ({ id: 'oc-1', tipo: 'estorno', pagamentoId: 'pix-o', assinanteId: 'pessoa-1', valorCentavos: 12000, ocorridaEm: '2026-11-20T12:00:00.000Z', motivoReportado: 'Teste', situacao: 'registrado', documentos: [], resultado: null, idExterno: null, ...o });

  it('estorno depois da liquidação retém a venda e registra a tarifa não recuperada', () => {
    const p = pg('pix-o');
    const d = uma([p], { externos: liquidarTudo(p), ocorrencias: [ocorrencia({})] });
    expect(d.situacao).toBe('bloqueada');
    expect(d.ajustes[0]).toMatchObject({ tipo: 'estorno', bloqueiaVenda: true, tarifaNaoRecuperadaCentavos: 100 });
  });

  it('estorno antes da liquidação cancela a distribuição', () => {
    const d = uma([pg('pix-o')], { ocorrencias: [ocorrencia({})] });
    expect(d.situacao).toBe('cancelada');
    expect(carteiraDe('casa365', lancamentosDe('casa365', [d], [])).disponivelCentavos).toBe(0);
  });

  it('contestação aberta retém a liquidação', () => {
    const d = uma([pg('pix-o')], { ocorrencias: [ocorrencia({ tipo: 'chargeback', situacao: 'em_contestacao' })] });
    expect(d.situacao).toBe('bloqueada');
    expect(lancamentosDe('casa365', [d], []).filter((x) => x.tipo === 'repasse').every((x) => x.status === 'bloqueado')).toBe(true);
  });

  it('ajuste financeiro aparece como informativo e não mexe no saldo', () => {
    const p = pg('pix-a');
    const d = uma([p], { externos: liquidarTudo(p), ajustes: [{ id: 'aj-1', vendaId: 'pix-a', pagamentoId: 'pix-a', valorCentavos: -50, motivo: 'Diferença de tarifa', registradoEm: '2026-11-10T12:00:00.000Z', registradoPor: 'Teste' }] });
    const l = lancamentosDe('floxhub', [d], []);
    expect(l.find((x) => x.tipo === 'ajuste')).toMatchObject({ status: 'informativo', afetaSaldo: false, ajusteCentavos: -50 });
    expect(carteiraDe('floxhub', l).disponivelCentavos).toBe(4400);
  });
});

describe('Saques (seções 18 e 19)', () => {
  const ok = { valorCentavos: 5000, beneficiario: 'casa365' as const, proprio: 'casa365' as const, disponivelCentavos: 10000, sacadoHojeCentavos: 0, contaValidada: true };

  it('aceita saque da própria carteira dentro do saldo e dos limites', () => {
    expect(validarSaque(ok)).toBeNull();
  });

  it.each([
    ['outra empresa', { proprio: 'floxhub' as const }, 'outro_beneficiario'],
    ['sem carteira própria', { proprio: null }, 'outro_beneficiario'],
    ['valor zero', { valorCentavos: 0 }, 'valor_invalido'],
    ['valor fracionado', { valorCentavos: 1000.5 }, 'valor_invalido'],
    ['abaixo do mínimo', { valorCentavos: LIMITES_SAQUE.minimoCentavos - 1 }, 'abaixo_minimo'],
    ['acima do saldo', { valorCentavos: 10001 }, 'acima_saldo'],
    ['acima do limite por saque', { valorCentavos: LIMITES_SAQUE.maximoPorSaqueCentavos + 1, disponivelCentavos: 10_000_000 }, 'acima_limite'],
    ['acima do limite diário', { valorCentavos: 400_000, disponivelCentavos: 10_000_000, sacadoHojeCentavos: LIMITES_SAQUE.maximoDiarioCentavos - 300_000 }, 'acima_limite_diario'],
    ['conta não validada', { contaValidada: false }, 'conta_nao_validada'],
  ])('recusa %s', (_nome, mudanca, motivo) => {
    expect(validarSaque({ ...ok, ...mudanca })).toBe(motivo);
  });

  it('o saque simulado conclui depois do prazo e registra no histórico', () => {
    const s = saque('p', 'casa365', 5000, '2026-12-05T14:00:00.000Z', 'em_processamento');
    expect(situacaoSaqueEm(s, new Date('2026-12-05T20:00:00.000Z')).situacao).toBe('em_processamento');
    const depois = situacaoSaqueEm(s, new Date('2026-12-07T12:00:00.000Z'));
    expect(depois.situacao).toBe('concluido');
    expect(depois.historico.at(-1)?.texto).toContain('Nenhum valor foi movimentado');
    expect(situacaoSaqueEm(saque('r', 'casa365', 5000, '2026-12-01T14:00:00.000Z', 'recusado'), new Date('2026-12-07T12:00:00.000Z')).situacao).toBe('recusado');
  });
});

describe('Conciliação do split (seção 22)', () => {
  const lanc = (d: DistribuicaoSplit) => [...lancamentosDe('floxhub', [d], []), ...lancamentosDe('casa365', [d], [])];

  it('venda liquidada como previsto fica conciliada e o extrato fecha com a venda', () => {
    const p = pg('pix-c');
    const d = uma([p], { externos: liquidarTudo(p) });
    const c = conciliarSplit(d, lanc(d), '2026-12-05');
    expect(c.situacao).toBe('conciliado');
    expect(c.divergencias).toEqual([]);
    expect(c.itens.find((i) => i.item === 'Extrato das carteiras')?.diferenca).toBe(0);
  });

  it('tarifa registrada diferente da estimada aparece como divergência', () => {
    const p = pg('pix-c');
    const d = uma([p], { externos: [externo(p, 1, { tarifaCentavos: 150 })] });
    expect(conciliarSplit(d, lanc(d), '2026-12-05').divergencias).toContain('A tarifa registrada pelo provedor é diferente da estimada.');
  });

  it('valor bruto diferente no provedor aparece como divergência', () => {
    const p = pg('pix-c');
    const d = uma([p], { externos: [externo(p, 1, { valorBrutoCentavos: 11900 })] });
    expect(conciliarSplit(d, lanc(d), '2026-12-05').situacao).toBe('divergencia');
  });

  it('parcela ainda não vencida fica pendente; vencida sem registro vira divergência', () => {
    const c3 = pg('c3', { valor: 30000, meses: 3, metodo: 'cartao', parcelas: 3 });
    const d = uma([c3]);
    expect(conciliarSplit(d, lanc(d), '2026-11-15').situacao).toBe('pendente');
    expect(conciliarSplit(d, lanc(d), '2026-12-15').divergencias).toContain('1 parcela(s) vencida(s) sem registro do provedor.');
  });
});

describe('Simulador (seção 12)', () => {
  const entrada = {
    valorCentavos: 30000,
    meses: 3,
    metodo: 'cartao' as const,
    parcelas: 3,
    descontoCentavos: 0,
    tarifa: null,
    responsabilidade: { ...REGRA_SPLIT_INICIAL.tarifas, modalidade: 'unica' as const, responsavel: 'casa365' as const },
    valorMesFloxhubCentavos: 4500,
    hoje: '2026-12-05',
  };

  it('calcula parcelas, tarifas e líquidos sem alterar a entrada', () => {
    const congelada = Object.freeze({ ...entrada, responsabilidade: Object.freeze({ ...entrada.responsabilidade }) });
    const r = simularSplit(congelada, PARAMETROS_DEMONSTRATIVOS);
    expect(r.parcelas.map((p) => [p.valorCentavos, p.floxhubCentavos, p.casa365Centavos])).toEqual([
      [10000, 4500, 5500],
      [10000, 4500, 5500],
      [10000, 4500, 5500],
    ]);
    expect(r.tarifas).toEqual({ total: 1200, floxhub: 0, casa365: 1200, semResponsavel: 0 });
    expect(r.liquidoFloxhubCentavos).toBe(13500);
    expect(r.liquido365Centavos).toBe(15300);
    expect(r.parcelas.map((p) => p.recebimentoEstimado)).toEqual(['2027-01-04', '2027-02-03', '2027-03-05']);
    expect(r.viabilidade.compativel).toBe(true);
  });

  it('usa a tarifa informada e o desconto, e aponta valor insuficiente', () => {
    const pix = simularSplit({ ...entrada, metodo: 'pix', parcelas: 1, valorCentavos: 12000, meses: 1, tarifa: { fixoCentavos: 50, percentualBp: 200 } }, PARAMETROS_DEMONSTRATIVOS);
    expect(pix.tarifas.total).toBe(290);
    const desconto = simularSplit({ ...entrada, descontoCentavos: 20000 }, PARAMETROS_DEMONSTRATIVOS);
    expect(desconto.viabilidade.alertas[0]?.tipo).toBe('insuficiente');
    expect(desconto.parcelas.reduce((t, p) => t + p.floxhubCentavos + p.casa365Centavos, 0)).toBe(10000);
  });
});

describe('Fechamento da Stella Domus', () => {
  const seis: RegraSplit = { ...REGRA_SPLIT_INICIAL, parametros: { impostoPercentualBp: 600, reservaReembolsoDias: 0, custoNotaFiscalCentavos: 49 } };

  it('desconta FloxHub, taxa informada pelo Asaas e 6% de imposto, mesmo antes da liquidação', () => {
    const p = pg('anual', { valor: 144000, meses: 12 });
    const d = uma([p], { externos: [externo(p, 1, { tarifaCentavos: 199, liquidadoEm: null })] }, [seis]);
    expect(fechamentoDaVenda(d)).toEqual({ vendaCentavos: 144000, floxhubCentavos: 54000, taxaCentavos: 199, taxaEstimada: false, impostoCentavos: 8640, notaFiscalCentavos: 49, sobraCentavos: 81112 });
  });

  it('sem o valor do Asaas usa a estimativa e avisa', () => {
    const d = uma([pg('mensal')], {}, [seis]);
    const f = fechamentoDaVenda(d);
    expect(f.taxaEstimada).toBe(true);
    expect(f.taxaCentavos).toBe(d.tarifas.total);
    expect(f.vendaCentavos).toBe(f.floxhubCentavos + f.taxaCentavos + f.impostoCentavos + f.notaFiscalCentavos + f.sobraCentavos);
  });

  it('no Asaas, cobra a parte fixa do cartão uma vez por venda parcelada', () => {
    const p = pg('doze', { valor: 144000, meses: 12, metodo: 'cartao', parcelas: 12, extra: { parametrosVersao: PARAMETROS_ASAAS.versao } });
    const esperado = 49 + 12 * 479; // R$ 120,00 × 3,99% = R$ 4,79 por parcela
    expect(fechamentoDaVenda(uma([p], {}, [seis])).taxaCentavos).toBe(esperado);
    expect(cronograma(p).reduce((t, c) => t + c.tarifaEstimadaCentavos, 0)).toBe(esperado);
  });

  it('soma por mês e deixa de fora a venda bloqueada', () => {
    const a = uma([pg('a')], {}, [seis]);
    const b = { ...a, vendaId: 'b', referencia: '2026-12-03' };
    const meses = fechamentoPorMes([a, b, { ...b, vendaId: 'c', situacao: 'bloqueada' }]);
    expect(meses.map((m) => [m.mes, m.vendas])).toEqual([['2026-12', 1], ['2026-11', 1]]);
  });
});
