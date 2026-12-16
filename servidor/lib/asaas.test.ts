import { describe, expect, it } from 'vitest';
import { converterReaisParaCentavos } from './asaas';
import { situacaoDoEvento, validarPayload } from './webhooks';

describe('conversão de valores', () => {
  it('converte reais para centavos sem erro de ponto flutuante', () => {
    expect(converterReaisParaCentavos(10.01)).toBe(1001);
    expect(converterReaisParaCentavos(0.3)).toBe(30);
    expect(converterReaisParaCentavos('10')).toBeNull();
    expect(converterReaisParaCentavos(Number.NaN)).toBeNull();
  });
});

describe('validação do webhook', () => {
  it('aceita evento conhecido com id', () => {
    const dados = { id: 'evt_05b708f961d739ea7eba7e4db318f621&368604920', event: 'PAYMENT_RECEIVED', payment: { id: 'pay_1' } };
    expect(validarPayload(dados).event).toBe('PAYMENT_RECEIVED');
  });

  it('recusa evento desconhecido e id ausente', () => {
    expect(() => validarPayload({ id: 'evt_12345678', event: 'OUTRO' })).toThrow(/não é tratado/);
    expect(() => validarPayload({ event: 'PAYMENT_RECEIVED' })).toThrow(/identificador/);
  });
});

describe('tradução de situações', () => {
  it('mapeia confirmação e reembolso', () => {
    expect(situacaoDoEvento('PAYMENT_RECEIVED')).toBe('confirmado');
    expect(situacaoDoEvento('PAYMENT_REFUNDED')).toBe('reembolsado');
    expect(situacaoDoEvento('SUBSCRIPTION_CREATED')).toBeNull();
  });
});
