import { describe, expect, it } from 'vitest';
import { calcularSplit, regraVigente, type RegraSplit } from './split';

const regras: RegraSplit[] = [
  { versao: 1, valorFixoCentavos: 1000, vigenteDesde: '2026-01-01T00:00:00Z', vigenteAte: '2026-06-01T00:00:00Z' },
  { versao: 2, valorFixoCentavos: 1500, vigenteDesde: '2026-06-01T00:00:00Z', vigenteAte: null },
];

describe('regra vigente', () => {
  it('escolhe pela data da venda', () => {
    expect(regraVigente(regras, '2026-03-15')?.versao).toBe(1);
    expect(regraVigente(regras, '2026-07-15')?.versao).toBe(2);
  });
});

describe('cálculo do split', () => {
  it('multiplica o valor fixo pelos meses contratados e deixa o restante para o 365', () => {
    const r = regraVigente(regras, '2026-07-15');
    expect(r && calcularSplit(r, 2, 10_000, 3)).toEqual({
      versao: 2,
      meses: 3,
      valorFixoCentavos: 1500,
      remuneracaoCentavos: 4500,
      centavos365: 5500,
    });
  });

  it('recusa versão divergente da gravada na venda', () => {
    const r = regraVigente(regras, '2026-03-15');
    expect(r && calcularSplit(r, 2, 10_000, 3)).toBeNull();
  });

  it('nunca deixa o 365 com valor negativo', () => {
    const r = regraVigente(regras, '2026-03-15');
    expect(r && calcularSplit(r, 1, 1000, 12)).toBeNull();
  });
});
