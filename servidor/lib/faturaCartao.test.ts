import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./cofre', () => ({ valoresEfetivos: async () => ({ base_url: 'https://api-sandbox.asaas.com/v3', api_key: 'teste' }) }));
vi.mock('./auditoria', () => ({ registrarEvento: vi.fn() }));

import { criarFaturaCartao } from './asaas';

const pedido = {
  chaveIdempotencia: 'site:1',
  pagamentoId: 'p1',
  valorCentavos: 118800,
  parcelas: 12,
  vencimento: '2026-12-24',
  descricao: 'Anual',
  sucessoUrl: 'https://a.test/ok',
  pagador: { nome: 'Ana Lima', cpfCnpj: '529.982.247-25', email: 'ana@a.test', celular: '81999990000' },
  splitValorFixoCentavos: 54000,
  walletId: 'carteira',
};

describe('cartão pela fatura', () => {
  const f = vi.fn();
  beforeEach(() => {
    f.mockReset();
    f.mockResolvedValueOnce(new Response(JSON.stringify({ id: 'cus_1' })));
    f.mockResolvedValueOnce(new Response(JSON.stringify({ id: 'pay_1', invoiceUrl: 'https://asaas.test/i/1' })));
    vi.stubGlobal('fetch', f);
  });
  const corpos = () => f.mock.calls.map((c) => JSON.parse((c[1] as { body: string }).body));

  it('parcela o total e divide o repasse, sem endereço nem dado de cartão', async () => {
    expect(await criarFaturaCartao(pedido)).toEqual({ idExterno: 'pay_1', url: 'https://asaas.test/i/1' });
    const [cliente, cobranca] = corpos();
    expect(cliente).toEqual({ name: 'Ana Lima', cpfCnpj: '52998224725', email: 'ana@a.test', mobilePhone: '81999990000', notificationDisabled: true });
    expect(cobranca).toMatchObject({ customer: 'cus_1', billingType: 'CREDIT_CARD', installmentCount: 12, totalValue: 1188, split: [{ walletId: 'carteira', totalFixedValue: 540 }] });
    expect(cobranca.value).toBeUndefined();
  });

  it('à vista usa o valor simples', async () => {
    await criarFaturaCartao({ ...pedido, valorCentavos: 12000, parcelas: 1, splitValorFixoCentavos: 4500 });
    expect(corpos()[1]).toMatchObject({ value: 120, split: [{ walletId: 'carteira', fixedValue: 45 }] });
    expect(corpos()[1].installmentCount).toBeUndefined();
  });

  it('sem o site cadastrado no Asaas, cria a cobrança sem o retorno automático', async () => {
    f.mockReset();
    f.mockResolvedValueOnce(new Response(JSON.stringify({ id: 'cus_1' })));
    f.mockResolvedValueOnce(new Response(JSON.stringify({ errors: [{ code: 'invalid_object', description: 'Não há nenhum domínio configurado em sua conta.' }] }), { status: 400 }));
    f.mockResolvedValueOnce(new Response(JSON.stringify({ id: 'pay_1', invoiceUrl: 'https://asaas.test/i/1' })));
    expect((await criarFaturaCartao(pedido)).idExterno).toBe('pay_1');
    expect(corpos()[1].callback).toBeDefined();
    expect(corpos()[2].callback).toBeUndefined();
  });
});
