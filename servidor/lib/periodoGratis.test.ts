import { describe, expect, it } from 'vitest';
import { novaVigenciaDoCheckout, operacaoDoCheckout, PLANO_GRATIS } from './checkout';
import { diasDoPeriodoGratis } from './periodoGratis';

describe('período grátis no servidor', () => {
  it('conta o dia da entrada no fuso de Recife', () => {
    // 23h30 do dia 23 em Recife já é dia 24 em UTC.
    expect(diasDoPeriodoGratis(new Date('2026-12-24T02:30:00Z'))).toEqual({ inicio: '2026-12-23', vencimento: '2026-12-25' });
    expect(diasDoPeriodoGratis(new Date('2026-12-30T12:00:00Z'))).toEqual({ inicio: '2026-12-30', vencimento: '2027-01-01' });
  });

  it('a compra feita durante o grátis vale na hora, sem esperar o fim dos 3 dias', () => {
    const atual = { planoId: PLANO_GRATIS, situacao: 'ativa', vencimento: '2026-12-25' };
    const agora = new Date('2026-12-24T12:00:00Z');
    const operacao = operacaoDoCheckout(atual, 'mensal', agora);
    expect(operacao).toBe('contratacao');
    expect(novaVigenciaDoCheckout(operacao, atual, 1, agora).inicio).toBe(agora.toISOString());
  });
});
