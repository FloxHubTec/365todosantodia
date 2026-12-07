import { describe, expect, it } from 'vitest';
import { REGRA_FINANCEIRA_VIGENTE } from '@/config/comercial';
import { IDS, planos } from '@/mocks/dados';
import type { Assinatura, Plano } from '@/types';
import { formatarMoeda } from './formatacao';
import {
  aplicarMudancaVencida,
  codigoPixDemonstrativo,
  dividirEmParcelas,
  ErroCondicoes,
  montarCondicoes,
  novaVigencia,
  operacaoPara,
  parcelasPermitidas,
  textoParcelas,
  valorPorMes,
} from './comercial';

const AGORA = new Date('2026-12-07T12:00:00.000Z');
const plano = (id: string): Plano => {
  const p = planos.find((x) => x.id === id);
  if (!p) throw new Error(`plano ${id} ausente`);
  return p;
};
const ANUAL = plano(IDS.planoAnual);
const MENSAL = plano(IDS.planoMensal);

function assinatura(extra: Partial<Assinatura> = {}): Assinatura {
  return {
    id: 'a1',
    assinanteId: 's1',
    planoId: IDS.planoAnual,
    situacao: 'ativa',
    inicio: '2026-01-10T12:00:00.000Z',
    vencimento: '2027-01-10T12:00:00.000Z',
    recorrente: false,
    canceladaEm: null,
    reativadaEm: null,
    condicoes: montarCondicoes(ANUAL, 'pix', 1, new Date('2026-01-10T12:00:00.000Z')),
    ...extra,
  };
}

describe('valores e parcelas (centavos inteiros)', () => {
  it('divide o total sem perder centavos; a diferença vai para a última parcela', () => {
    for (const total of [39900, 12000, 10001, 1]) {
      for (const n of [1, 3, 7, 12]) {
        const partes = dividirEmParcelas(total, n);
        expect(partes).toHaveLength(n);
        expect(partes.reduce((a, b) => a + b, 0)).toBe(total);
        expect(partes.every(Number.isInteger)).toBe(true);
      }
    }
    expect(dividirEmParcelas(10001, 3)).toEqual([3333, 3333, 3335]);
  });

  it('descreve parcelas iguais e diferentes sem esconder o total', () => {
    expect(textoParcelas(12000, 1, formatarMoeda)).toMatch(/^à vista, R\$\s120,00$/);
    expect(textoParcelas(12000, 12, formatarMoeda)).toMatch(/^12 parcelas de R\$\s10,00$/);
    expect(textoParcelas(10001, 3, formatarMoeda)).toMatch(/^2 parcelas de R\$\s33,33 e 1 de R\$\s33,35$/);
  });

  it('PIX é sempre à vista; cartão respeita o limite do plano', () => {
    expect(parcelasPermitidas(ANUAL, 'pix')).toEqual([1]);
    expect(parcelasPermitidas(ANUAL, 'cartao')).toHaveLength(ANUAL.parcelasMaximas);
    expect(parcelasPermitidas(MENSAL, 'cartao')).toEqual([1]);
  });

  it('o equivalente por mês é só comparação e vem do total', () => {
    expect(valorPorMes(ANUAL)).toBe(Math.round(ANUAL.precoCentavos / 12));
  });
});

describe('condições contratadas (RN-02.11)', () => {
  it('congela plano, versão, valor, benefícios e regra financeira no momento da contratação', () => {
    const c = montarCondicoes(ANUAL, 'cartao', 12, AGORA);
    expect(c).toMatchObject({ planoId: ANUAL.id, planoVersao: ANUAL.versao, valorCentavos: ANUAL.precoCentavos, metodo: 'cartao', parcelas: 12, regraFinanceiraVersao: REGRA_FINANCEIRA_VIGENTE.versao, contratadaEm: AGORA.toISOString() });
    // Mudança posterior no catálogo não altera o que foi contratado.
    const catalogoNovo = { ...ANUAL, precoCentavos: 99900, versao: ANUAL.versao + 1, beneficios: ['Outro'] };
    expect(c.valorCentavos).toBe(ANUAL.precoCentavos);
    expect(c.beneficios).not.toBe(ANUAL.beneficios);
    expect(montarCondicoes(catalogoNovo, 'pix', 1, AGORA).planoVersao).toBe(ANUAL.versao + 1);
  });

  it('recusa plano inativo, método não aceito e parcelas fora do limite', () => {
    expect(() => montarCondicoes({ ...ANUAL, ativo: false }, 'pix', 1)).toThrow(ErroCondicoes);
    expect(() => montarCondicoes({ ...ANUAL, metodos: ['pix'] }, 'cartao', 1)).toThrow(ErroCondicoes);
    expect(() => montarCondicoes(ANUAL, 'pix', 3)).toThrow(ErroCondicoes);
    expect(() => montarCondicoes(ANUAL, 'cartao', ANUAL.parcelasMaximas + 1)).toThrow(ErroCondicoes);
  });
});

describe('operação e vigência', () => {
  it('decide entre contratação, renovação, troca e reativação', () => {
    expect(operacaoPara(null, IDS.planoAnual, AGORA)).toBe('contratacao');
    expect(operacaoPara(assinatura({ situacao: 'pendente' }), IDS.planoAnual, AGORA)).toBe('contratacao');
    expect(operacaoPara(assinatura(), IDS.planoAnual, AGORA)).toBe('renovacao');
    expect(operacaoPara(assinatura(), IDS.planoMensal, AGORA)).toBe('alteracao');
    expect(operacaoPara(assinatura({ situacao: 'expirada', vencimento: '2026-11-01T12:00:00.000Z' }), IDS.planoAnual, AGORA)).toBe('reativacao');
    expect(operacaoPara(assinatura({ situacao: 'cancelada' }), IDS.planoAnual, AGORA)).toBe('reativacao');
    expect(operacaoPara(assinatura({ vencimento: '2026-12-01T12:00:00.000Z' }), IDS.planoAnual, AGORA)).toBe('reativacao');
  });

  it('renovação antecipada soma ao vencimento; contratação começa na confirmação (PD-123)', () => {
    const atual = assinatura();
    expect(novaVigencia('renovacao', atual, 12, AGORA)).toEqual({ inicio: atual.vencimento, vencimento: '2028-01-10T12:00:00.000Z' });
    expect(novaVigencia('contratacao', null, 1, AGORA)).toEqual({ inicio: AGORA.toISOString(), vencimento: '2027-01-07T12:00:00.000Z' });
    const vencida = assinatura({ situacao: 'expirada', vencimento: '2026-11-01T12:00:00.000Z' });
    expect(novaVigencia('reativacao', vencida, 3, AGORA).inicio).toBe(AGORA.toISOString());
  });

  it('troca de plano começa no fim do período atual e só é aplicada quando a data chega', () => {
    const atual = assinatura();
    const { inicio } = novaVigencia('alteracao', atual, 1, AGORA);
    expect(inicio).toBe(atual.vencimento);
    const comMudanca: Assinatura = { ...atual, mudancaProgramada: { planoId: IDS.planoMensal, aPartirDe: inicio, pagamentoId: 'p1', condicoes: montarCondicoes(MENSAL, 'pix', 1, AGORA) } };
    expect(aplicarMudancaVencida(comMudanca, AGORA)).toBe(comMudanca);
    const depois = aplicarMudancaVencida(comMudanca, new Date('2027-01-11T12:00:00.000Z'));
    expect(depois).toMatchObject({ planoId: IDS.planoMensal, inicio: atual.vencimento, vencimento: '2027-02-10T12:00:00.000Z', mudancaProgramada: null });
  });
});

describe('PIX demonstrativo', () => {
  it('o código não segue o padrão do PIX e se identifica como demonstração', () => {
    const codigo = codigoPixDemonstrativo('DEMO-12345678');
    expect(codigo.startsWith('000201')).toBe(false);
    expect(codigo).toMatch(/DEMONSTRACAO/);
    expect(codigo).toMatch(/NAO-PAGAVEL/);
  });
});
