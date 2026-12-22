import { describe, expect, it } from 'vitest';
import { taxaDoPagamento } from './conciliacao';

describe('taxa real do Asaas', () => {
  it('calcula a taxa na confirmação, sem marcar como liquidada', () => {
    expect(taxaDoPagamento('chk_1', 'PAYMENT_CONFIRMED', { value: 120, netValue: 114.72, status: 'CONFIRMED', installmentNumber: 2 })).toEqual({
      idExterno: 'chk_1', parcela: 2, valorCentavos: 12000, liquidacaoCentavos: null, tarifaCentavos: 528, situacaoExterna: 'CONFIRMED',
    });
  });

  it('no recebimento guarda também o líquido', () => {
    expect(taxaDoPagamento('pay_1', 'PAYMENT_RECEIVED', { value: 120, netValue: 118.01 })).toMatchObject({ parcela: 1, liquidacaoCentavos: 11801, tarifaCentavos: 199 });
  });

  it('ignora aviso sem líquido ou de outro tipo', () => {
    expect(taxaDoPagamento('pay_1', 'PAYMENT_RECEIVED', { value: 120 })).toBeNull();
    expect(taxaDoPagamento('pay_1', 'CHECKOUT_PAID', undefined)).toBeNull();
  });
});
