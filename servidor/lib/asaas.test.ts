import { describe, expect, it } from 'vitest';
import { converterReaisParaCentavos, corpoDoCheckout, ehSandbox, motivosDaRecusa, normalizarBase } from './asaas';
import { reembolsoEstornado } from './pagamentoConfirmacao';
import { situacaoDoEvento, validarPayload } from './webhooks';

describe('conversão de valores', () => {
  it('converte reais para centavos sem erro de ponto flutuante', () => {
    expect(converterReaisParaCentavos(10.01)).toBe(1001);
    expect(converterReaisParaCentavos(0.3)).toBe(30);
    expect(converterReaisParaCentavos('10')).toBeNull();
    expect(converterReaisParaCentavos(Number.NaN)).toBeNull();
  });
});

describe('motivo da recusa', () => {
  it('guarda código e motivo, sem dados pessoais', () => {
    expect(
      motivosDaRecusa({ errors: [{ code: 'invalid_action', description: 'O documento 123.456.789-09 de ana@exemplo.invalid é inválido.' }] }),
    ).toEqual([{ codigo: 'invalid_action', motivo: 'O documento [número] de [e-mail] é inválido.' }]);
    expect(motivosDaRecusa({})).toEqual([]);
  });
});

describe('endereço da API', () => {
  it('mantém ou acrescenta a versão uma única vez', () => {
    expect(normalizarBase('https://api-sandbox.asaas.com')).toBe('https://api-sandbox.asaas.com/v3');
    expect(normalizarBase('https://api-sandbox.asaas.com/v3/')).toBe('https://api-sandbox.asaas.com/v3');
    expect(normalizarBase(' https://api.asaas.com/v3 ')).toBe('https://api.asaas.com/v3');
  });
});

describe('checkout hospedado', () => {
  const pedido = {
    valorCentavos: 12000,
    maxParcelas: 3,
    descricao: 'Plano Mensal com um nome bem comprido',
    sucessoUrl: 'https://app.exemplo.test/sucesso',
    canceladoUrl: 'https://app.exemplo.test/cancelado',
    expiradoUrl: 'https://app.exemplo.test/expirado',
    chaveIdempotencia: 'pagamento:checkout',
  };

  it('segue o contrato: sem customer e sem customerData, com imagem e nome curto', () => {
    const corpo = JSON.parse(JSON.stringify(corpoDoCheckout(pedido)));
    expect(corpo.customer).toBeUndefined();
    // Com customerData o Asaas exige telefone e endereço completos; o pagador preenche na página.
    expect(corpo.customerData).toBeUndefined();
    expect(corpo.callback).toEqual({
      successUrl: pedido.sucessoUrl,
      cancelUrl: pedido.canceladoUrl,
      expiredUrl: pedido.expiradoUrl,
    });
    expect(corpo.items[0].name.length).toBeLessThanOrEqual(30);
    expect(corpo.items[0]).toMatchObject({ quantity: 1, value: 120 });
    expect(corpo.items[0].imageBase64).toBeTruthy();
    expect(corpo.installment).toEqual({ maxInstallmentCount: 3 });
    expect(corpo.chargeTypes).toEqual(['DETACHED', 'INSTALLMENT']);
  });

  it('à vista não envia installment', () => {
    const corpo = JSON.parse(JSON.stringify(corpoDoCheckout({ ...pedido, maxParcelas: 1 })));
    expect(corpo.chargeTypes).toEqual(['DETACHED']);
    expect(corpo.installment).toBeUndefined();
  });

  it('envia o split da FloxHub no Checkout quando há carteira e valor', () => {
    const corpo = JSON.parse(JSON.stringify(corpoDoCheckout({ ...pedido, maxParcelas: 1, splitValorFixoCentavos: 54000, walletId: 'wallet-floxhub' })));
    expect(corpo.splits).toEqual([{ walletId: 'wallet-floxhub', fixedValue: 540 }]);
    const parcelado = JSON.parse(JSON.stringify(corpoDoCheckout({ ...pedido, maxParcelas: 12, splitValorFixoCentavos: 54000, walletId: 'wallet-floxhub' })));
    expect(parcelado.splits).toEqual([{ walletId: 'wallet-floxhub', totalFixedValue: 540 }]);
  });

  it('sem carteira ou sem valor não envia splits', () => {
    expect(JSON.parse(JSON.stringify(corpoDoCheckout({ ...pedido, splitValorFixoCentavos: 4500 }))).splits).toBeUndefined();
    expect(JSON.parse(JSON.stringify(corpoDoCheckout({ ...pedido, walletId: 'wallet-floxhub' }))).splits).toBeUndefined();
    expect(JSON.parse(JSON.stringify(corpoDoCheckout({ ...pedido, splitValorFixoCentavos: 0, walletId: 'wallet-floxhub' }))).splits).toBeUndefined();
  });

  it('reconhece o ambiente pela URL', () => {
    expect(ehSandbox('https://api-sandbox.asaas.com/v3')).toBe(true);
    expect(ehSandbox('https://api.asaas.com/v3')).toBe(false);
  });
});

describe('validação do webhook', () => {
  it('aceita evento conhecido com id', () => {
    const dados = { id: 'evt_05b708f961d739ea7eba7e4db318f621&368604920', event: 'PAYMENT_RECEIVED', payment: { id: 'pay_1' } };
    expect(validarPayload(dados).event).toBe('PAYMENT_RECEIVED');
  });

  it('aceita evento não interpretado e recusa formato inválido ou id ausente', () => {
    // Recusar um evento que não tratamos faria o Asaas interromper a fila.
    expect(validarPayload({ id: 'evt_12345678', event: 'OUTRO_EVENTO' }).event).toBe('OUTRO_EVENTO');
    expect(() => validarPayload({ id: 'evt_12345678', event: '' })).toThrow(/tipo válido/);
    expect(() => validarPayload({ event: 'PAYMENT_RECEIVED' })).toThrow(/identificador/);
  });
});

describe('estorno do reembolso', () => {
  it('marca o pedido como aprovado e concluído sem perder o motivo da pessoa', () => {
    const atual = { solicitadaEm: '2026-12-17T18:37:36.974Z', motivo: 'paguei duas vezes', situacao: 'em_analise', origem: 'assinante', valorSolicitadoCentavos: null };
    const r = reembolsoEstornado(atual, 30000, '2026-12-17T18:45:00.000Z', 'pay_1');
    expect(r).toMatchObject({
      situacao: 'aprovado',
      valorAprovadoCentavos: 30000,
      motivo: 'paguei duas vezes',
      origem: 'assinante',
      decididoEm: '2026-12-17T18:45:00.000Z',
      estorno: { situacao: 'concluido', idExterno: 'pay_1', concluidoEm: '2026-12-17T18:45:00.000Z' },
    });
  });

  it('funciona mesmo sem pedido anterior registrado', () => {
    const r = reembolsoEstornado(null, 12000, '2026-12-17T18:45:00.000Z', null);
    expect(r).toMatchObject({ situacao: 'aprovado', solicitadaEm: '2026-12-17T18:45:00.000Z', valorAprovadoCentavos: 12000 });
  });
});

describe('tradução de situações', () => {
  it('mapeia confirmação e reembolso', () => {
    expect(situacaoDoEvento('PAYMENT_RECEIVED')).toBe('confirmado');
    expect(situacaoDoEvento('PAYMENT_REFUNDED')).toBe('reembolsado');
    expect(situacaoDoEvento('SUBSCRIPTION_CREATED')).toBeNull();
    expect(situacaoDoEvento('CHECKOUT_PAID')).toBe('confirmado');
    expect(situacaoDoEvento('CHECKOUT_EXPIRED')).toBe('expirado');
  });
});
