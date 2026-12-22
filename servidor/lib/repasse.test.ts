import { describe, expect, it } from 'vitest';
import { calcularRepasse } from './repasse';

const base = { regra: { valorFixoCentavos: 4500 }, meses: 1, valorCentavos: 12000, carteira: 'floxhub', carteiraEmissora: 'stella' };

describe('repasse da FloxHub', () => {
  it.each([
    [1, 12000, 4500],
    [3, 32970, 13500],
    [12, 109700, 54000],
    [12, 100000, 54000],
  ])('%i mês(es) de plano por %i centavos repassa %i', (meses, valorCentavos, esperado) => {
    expect(calcularRepasse({ ...base, meses, valorCentavos })).toEqual({ splitValorFixoCentavos: esperado, walletId: 'floxhub', motivo: null });
  });

  it('não envia repasse para a própria conta emissora, sem carteira, sem regra ou sem valor suficiente', () => {
    expect(calcularRepasse({ ...base, carteiraEmissora: 'floxhub' }).motivo).toBe('carteira_da_propria_conta');
    expect(calcularRepasse({ ...base, carteira: null }).motivo).toBe('sem_carteira');
    expect(calcularRepasse({ ...base, regra: null }).motivo).toBe('sem_regra');
    expect(calcularRepasse({ ...base, meses: undefined }).motivo).toBe('meses_invalidos');
    expect(calcularRepasse({ ...base, meses: 3 }).motivo).toBe('valor_insuficiente');
  });

  it('quando não dá para consultar a conta emissora, mantém o repasse cadastrado', () => {
    expect(calcularRepasse({ ...base, carteiraEmissora: null }).walletId).toBe('floxhub');
  });
});
