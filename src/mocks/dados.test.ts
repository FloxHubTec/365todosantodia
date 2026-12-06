import { describe, expect, it } from 'vitest';
import { assinaturas, DATA_REFERENCIA } from './dados';

describe('dados de demonstração', () => {
  it('vencimentos coerentes com a situação de cada assinatura', () => {
    const referencia = new Date(DATA_REFERENCIA).getTime();
    for (const a of assinaturas) {
      const vence = new Date(a.vencimento).getTime();
      if (a.situacao === 'ativa' || a.situacao === 'pendente') expect(vence, a.id).toBeGreaterThan(referencia);
      else expect(vence, a.id).toBeLessThan(referencia);
      expect(new Date(a.inicio).getTime()).toBeLessThan(vence);
    }
  });
});
