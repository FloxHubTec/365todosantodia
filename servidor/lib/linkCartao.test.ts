import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ registrarEvento: vi.fn() }));
vi.mock('./cofre', () => ({ valoresEfetivos: async () => ({ base_url: 'https://api-sandbox.asaas.com/v3', api_key: 'teste' }) }));
vi.mock('./auditoria', () => ({ registrarEvento: m.registrarEvento }));

import { criarLinkCartao, localizarCobrancaDoCartao } from './asaas';

const pedido = { chaveIdempotencia: 'site:1', pagamentoId: 'p1', valorCentavos: 118800, maxParcelas: 12, descricao: 'Anual', sucessoUrl: 'https://a.test/ok', splitValorFixoCentavos: 54000 };
const aceito = () => new Response(JSON.stringify({ id: '725104409743', url: 'https://asaas.test/c/1' }));

describe('cartão pelo link de pagamento', () => {
  const f = vi.fn();
  const corpos = () => f.mock.calls.map((c) => JSON.parse((c[1] as { body: string }).body));
  beforeEach(() => {
    f.mockReset();
    m.registrarEvento.mockClear();
    vi.stubGlobal('fetch', f);
  });

  it('não exige endereço, vale para uma venda e anota o repasse', async () => {
    f.mockResolvedValueOnce(aceito());
    expect(await criarLinkCartao(pedido)).toEqual({ idExterno: '725104409743', url: 'https://asaas.test/c/1' });
    expect(corpos()[0]).toMatchObject({ billingType: 'CREDIT_CARD', chargeType: 'INSTALLMENT', maxInstallmentCount: 12, value: 1188, isAddressRequired: false, limit: 1, externalReference: 'site:1' });
    expect(m.registrarEvento).toHaveBeenCalledWith(expect.objectContaining({ acao: 'repasse_devido', dados: { pagamento_id: 'p1', valor_centavos: 54000 } }));
  });

  it('sem o site cadastrado no Asaas, cria sem o retorno automático', async () => {
    f.mockResolvedValueOnce(new Response(JSON.stringify({ errors: [{ code: 'x', description: 'Não há nenhum domínio configurado em sua conta.' }] }), { status: 400 }));
    f.mockResolvedValueOnce(aceito());
    await criarLinkCartao({ ...pedido, maxParcelas: 1 });
    expect(corpos()[0].callback).toBeDefined();
    expect(corpos()[1]).toMatchObject({ chargeType: 'DETACHED' });
    expect(corpos()[1].callback).toBeUndefined();
  });

  it('acha a cobrança do link pela nossa referência', async () => {
    f.mockResolvedValueOnce(new Response(JSON.stringify({ data: [{ id: 'pay_1', status: 'CONFIRMED' }] })));
    expect(await localizarCobrancaDoCartao('725104409743', 'site:1')).toBe('pay_1');
    expect(String(f.mock.calls[0]![0])).toContain('externalReference=site%3A1');
  });
});
