import { describe, expect, it } from 'vitest';
import { avaliarCupomDoCheckout, descontoDoCupom, motivoDeRecusa, type CupomParaCheckout, type ContextoDeRecusa } from './cupom';
import type { RegraSplit } from './split';

const cupom = (extra: Partial<CupomParaCheckout> = {}): CupomParaCheckout => ({
  codigo: '365AGORA',
  tipo: 'percentual',
  valor: 1000,
  vigenciaInicio: '2026-12-01',
  vigenciaFim: '2026-12-31',
  planosElegiveis: ['plano-mensal'],
  limiteUsos: 10,
  limitePorPessoa: 1,
  status: 'ativo',
  ...extra,
});

const ctx = (extra: Partial<ContextoDeRecusa> = {}): ContextoDeRecusa => ({
  planoId: 'plano-mensal',
  hoje: '2026-12-21',
  usosTotais: 0,
  usosDaPessoa: 0,
  ...extra,
});

const regra: RegraSplit = { versao: 1, valorFixoCentavos: 1000, vigenteDesde: '2026-01-01', vigenteAte: null };
const plano = { id: 'plano-mensal', precoCentavos: 12_000, meses: 1 };

describe('descontoDoCupom', () => {
  it('aplica percentual em pontos-base', () => {
    expect(descontoDoCupom({ tipo: 'percentual', valor: 1000 }, 12_000)).toBe(1200);
  });

  it('aplica valor fixo sem passar do preço', () => {
    expect(descontoDoCupom({ tipo: 'valor', valor: 3000 }, 12_000)).toBe(3000);
    expect(descontoDoCupom({ tipo: 'valor', valor: 99_999 }, 12_000)).toBe(12_000);
  });
});

describe('motivoDeRecusa', () => {
  it('aceita um cupom válido', () => {
    expect(motivoDeRecusa(cupom(), ctx())).toBeNull();
  });

  it('recusa inativo, fora da vigência, de outro plano e esgotado', () => {
    expect(motivoDeRecusa(cupom({ status: 'pausado' }), ctx())).toMatch(/não está ativo/);
    expect(motivoDeRecusa(cupom(), ctx({ hoje: '2026-11-30' }))).toMatch(/ainda não/);
    expect(motivoDeRecusa(cupom(), ctx({ hoje: '2027-01-01' }))).toMatch(/expirou/);
    expect(motivoDeRecusa(cupom(), ctx({ planoId: 'plano-anual' }))).toMatch(/não vale para este plano/);
    expect(motivoDeRecusa(cupom(), ctx({ usosTotais: 10 }))).toMatch(/todo usado/);
    expect(motivoDeRecusa(cupom(), ctx({ usosDaPessoa: 1 }))).toMatch(/já usou/);
  });
});

describe('avaliarCupomDoCheckout', () => {
  it('calcula o desconto e o valor final', () => {
    expect(avaliarCupomDoCheckout(cupom(), plano, { ...ctx(), regra })).toEqual({
      valido: true,
      motivo: null,
      descontoCentavos: 1200,
      finalCentavos: 10_800,
    });
  });

  it('recusa o desconto que deixa o valor abaixo do repasse fixo do split', () => {
    const quaseTudo = cupom({ tipo: 'valor', valor: 11_500 });
    const r = avaliarCupomDoCheckout(quaseTudo, plano, { ...ctx(), regra });
    expect(r.valido).toBe(false);
    expect(r.motivo).toMatch(/regra financeira/);
    expect(r.finalCentavos).toBe(12_000);
  });

  it('recusa sem regra de split vigente', () => {
    expect(avaliarCupomDoCheckout(cupom(), plano, { ...ctx(), regra: null }).valido).toBe(false);
  });

  it('mantém o motivo do cupom inválido', () => {
    const r = avaliarCupomDoCheckout(cupom({ status: 'encerrado' }), plano, { ...ctx(), regra });
    expect(r).toMatchObject({ valido: false, descontoCentavos: 0, finalCentavos: 12_000 });
  });
});
