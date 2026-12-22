import { beforeEach, describe, expect, it, vi } from 'vitest';

const simulado = vi.hoisted(() => ({
  pagamento: {} as Record<string, unknown>,
  devido: [] as Array<{ acao: string }>,
  atualizarSplit: vi.fn(),
  registrarEvento: vi.fn(),
}));
vi.mock('./asaas', async (original) => ({
  ...(await original<typeof import('./asaas')>()),
  carteiraEmissora: async () => 'stella',
  atualizarSplit: simulado.atualizarSplit,
}));
vi.mock('./auditoria', () => ({ registrarEvento: simulado.registrarEvento }));
vi.mock('./clienteGateway', () => ({ carteiraDaFloxhub: async () => 'floxhub' }));
vi.mock('./cupom', () => ({ regraSplitVigente: async () => ({ valorFixoCentavos: 4500 }) }));
vi.mock('./clienteServidor', () => ({
  clienteServidor: () => ({
    from: () => ({ select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: simulado.pagamento, error: null }),
        }),
        in: () => ({ eq: () => ({ order: () => ({ limit: async () => ({ data: simulado.devido, error: null }) }) }) }),
      }),
    }),
  }),
}));

import { calcularRepasse, conferirRepasseAVista } from './repasse';

const base = { regra: { valorFixoCentavos: 4500 }, meses: 1, valorCentavos: 12000, carteira: 'floxhub', carteiraEmissora: 'stella' };

describe('repasse da FloxHub', () => {
  it.each([
    [1, 12000, 4500],
    [3, 32970, 13500],
    [12, 109700, 54000],
    [12, 100000, 54000],
  ])('%i mês(es) de plano por %i centavos repassa %i', (meses, valorCentavos, esperado) => {
    expect(calcularRepasse({ ...base, meses, valorCentavos })).toEqual({ splitValorFixoCentavos: esperado, walletId: 'floxhub', motivo: null });
  });

  it('não envia repasse para a própria conta emissora, sem carteira, sem regra ou sem valor suficiente', () => {
    expect(calcularRepasse({ ...base, carteiraEmissora: 'floxhub' }).motivo).toBe('carteira_da_propria_conta');
    expect(calcularRepasse({ ...base, carteira: null }).motivo).toBe('sem_carteira');
    expect(calcularRepasse({ ...base, regra: null }).motivo).toBe('sem_regra');
    expect(calcularRepasse({ ...base, meses: undefined }).motivo).toBe('meses_invalidos');
    expect(calcularRepasse({ ...base, meses: 3 }).motivo).toBe('valor_insuficiente');
  });

  it('quando não dá para consultar a conta emissora, mantém o repasse cadastrado', () => {
    expect(calcularRepasse({ ...base, carteiraEmissora: null }).walletId).toBe('floxhub');
  });
});

describe('compra parcelada paga à vista', () => {
  beforeEach(() => {
    simulado.pagamento = { valor_centavos: 32970, metodo: 'cartao', parcelas: 3, condicoes: { meses: 3 } };
    simulado.devido = [];
    simulado.atualizarSplit.mockReset().mockResolvedValue(undefined);
    simulado.registrarEvento.mockReset().mockResolvedValue(undefined);
  });

  it('não mexe quando o repasse saiu inteiro, nem quando o pedido já era à vista', async () => {
    await conferirRepasseAVista('p1', { id: 'pay_1', split: [{ walletId: 'floxhub', fixedValue: 135 }] });
    simulado.pagamento.parcelas = 1;
    await conferirRepasseAVista('p1', { id: 'pay_1', split: [] });
    expect(simulado.atualizarSplit).not.toHaveBeenCalled();
    expect(simulado.registrarEvento).not.toHaveBeenCalled();
  });

  it('corrige o repasse menor e registra, mesmo com anotação anulada', async () => {
    simulado.devido = [{ acao: 'repasse_devido_anulado' }];
    await conferirRepasseAVista('p1', { id: 'pay_1', split: [{ walletId: 'floxhub', fixedValue: 45 }] });
    expect(simulado.atualizarSplit).toHaveBeenCalledWith('pay_1', 'floxhub', 13500);
    expect(simulado.registrarEvento.mock.calls[0]?.[0]).toMatchObject({ acao: 'repasse_corrigido' });
  });

  it('não mexe quando o repasse já foi anotado como devido', async () => {
    simulado.devido = [{ acao: 'repasse_devido' }];
    await conferirRepasseAVista('p1', { id: 'pay_1', split: null });
    expect(simulado.atualizarSplit).not.toHaveBeenCalled();
    expect(simulado.registrarEvento).not.toHaveBeenCalled();
  });

  it('registra a divergência quando o Asaas recusa a correção', async () => {
    simulado.atualizarSplit.mockRejectedValue(new Error('recusado'));
    await conferirRepasseAVista('p1', { id: 'pay_1', split: null });
    expect(simulado.registrarEvento.mock.calls[0]?.[0]).toMatchObject({ acao: 'repasse_divergente', resultado: 'falha' });
  });
});
