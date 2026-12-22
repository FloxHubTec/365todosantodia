import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ registrarEvento: vi.fn() }));
vi.mock('./cofre', () => ({ valoresEfetivos: async () => ({ base_url: 'https://api-sandbox.asaas.com/v3', api_key: 'teste' }) }));
vi.mock('./auditoria', () => ({ registrarEvento: m.registrarEvento }));

import { criarCheckout, criarCobrancaPix } from './asaas';

const BLOQUEIO = 'Solicitação de Split temporariamente desabilitada.';
const recusa = (...motivos: string[]) => new Response(JSON.stringify({ errors: motivos.map((description) => ({ code: 'invalid_object', description })) }), { status: 400 });
const aceita = () => new Response(JSON.stringify({ id: 'chk_1', link: 'https://asaas.com/c/1', status: 'PENDING' }));
const corpos = (f: ReturnType<typeof vi.fn>) => f.mock.calls.map((c) => JSON.parse((c[1] as { body: string }).body));
const checkout = {
  valorCentavos: 32970,
  maxParcelas: 3,
  descricao: 'Trimestral',
  sucessoUrl: 'https://a.test/s',
  canceladoUrl: 'https://a.test/c',
  expiradoUrl: 'https://a.test/e',
  pagamentoId: 'pag-1',
  splitValorFixoCentavos: 13500,
  walletId: 'carteira',
};

describe('split barrado pelo Asaas', () => {
  beforeEach(() => m.registrarEvento.mockClear());

  it('tenta com split, anota o repasse devido e cria o checkout sem ele', async () => {
    const f = vi.fn().mockResolvedValueOnce(recusa(BLOQUEIO)).mockResolvedValueOnce(aceita());
    vi.stubGlobal('fetch', f);
    expect((await criarCheckout(checkout)).url).toBe('https://asaas.com/c/1');
    const [primeiro, segundo] = corpos(f);
    expect(primeiro.splits).toEqual([{ walletId: 'carteira', totalFixedValue: 135 }]);
    expect(segundo.splits).toBeUndefined();
    expect(segundo.items).toEqual(primeiro.items);
    expect(m.registrarEvento).toHaveBeenCalledWith(expect.objectContaining({ acao: 'repasse_devido', dados: { pagamento_id: 'pag-1', valor_centavos: 13500 } }));
  });

  it('faz o mesmo no PIX', async () => {
    const f = vi.fn().mockResolvedValueOnce(recusa(BLOQUEIO)).mockResolvedValueOnce(aceita());
    vi.stubGlobal('fetch', f);
    await criarCobrancaPix({ chaveIdempotencia: 'k', pagamentoId: 'pag-2', valorCentavos: 109700, vencimento: '2026-12-23', descricao: 'x', clienteProvedor: 'cus_1', splitValorFixoCentavos: 54000, walletId: 'carteira' });
    expect(corpos(f).map((c) => Boolean(c.split))).toEqual([true, false]);
  });

  it('com split aceito, não anota nada', async () => {
    const f = vi.fn().mockResolvedValueOnce(aceita());
    vi.stubGlobal('fetch', f);
    await criarCheckout(checkout);
    expect(f).toHaveBeenCalledTimes(1);
    expect(m.registrarEvento).not.toHaveBeenCalled();
  });

  it('com qualquer outro motivo junto, a cobrança para', async () => {
    const f = vi.fn().mockResolvedValueOnce(recusa(BLOQUEIO, 'O valor informado é inválido.'));
    vi.stubGlobal('fetch', f);
    await expect(criarCheckout(checkout)).rejects.toMatchObject({ codigo: 'FALHA_PROVEDOR' });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it.each(['Wallet do split inválida.', 'Não é permitido split para a própria carteira.'])('erro de cadastro do repasse para a cobrança: %s', async (motivo) => {
    const f = vi.fn().mockResolvedValueOnce(recusa(motivo));
    vi.stubGlobal('fetch', f);
    await expect(criarCheckout(checkout)).rejects.toMatchObject({ codigo: 'FALHA_PROVEDOR' });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('anula a anotação quando a cobrança sem split também falha', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(recusa(BLOQUEIO)).mockResolvedValueOnce(recusa('Outro erro.')));
    await expect(criarCheckout(checkout)).rejects.toMatchObject({ codigo: 'FALHA_PROVEDOR' });
    const acoes = m.registrarEvento.mock.calls.map((c) => c[0].acao).filter((a: string) => a.startsWith('repasse'));
    expect(acoes).toEqual(['repasse_devido', 'repasse_devido_anulado']);
  });
});
