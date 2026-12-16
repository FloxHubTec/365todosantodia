import { describe, expect, it } from 'vitest';
import { LIMITE_SAQUE_CENTAVOS, validarPedido } from './saques';

const pedido = {
  chaveIdempotencia: 'saque:beneficiario:2026-12-14:001',
  beneficiarioId: '11111111-1111-4111-8111-111111111111',
  valorCentavos: 1000,
  solicitadoPor: 'Operação FloxHub',
  confirmadoPor: 'Master FloxHub',
  confirmacao: 'CONFIRMO',
};

describe('validação de saque', () => {
  it('aceita pedido completo', () => {
    expect(validarPedido(pedido)).toBeNull();
  });

  it('exige confirmação reforçada', () => {
    expect(validarPedido({ ...pedido, confirmacao: 'ok' })).toBe('confirmacao');
  });

  it('recusa valor acima do limite por saque', () => {
    expect(validarPedido({ ...pedido, valorCentavos: LIMITE_SAQUE_CENTAVOS + 1 })).toBe('limite');
    expect(validarPedido({ ...pedido, valorCentavos: 0 })).toBe('valor');
  });

  it('recusa responsável vazio e chave curta', () => {
    expect(validarPedido({ ...pedido, solicitadoPor: '' })).toBe('responsavel');
    expect(validarPedido({ ...pedido, chaveIdempotencia: 'curta' })).toBe('chave');
  });
});
