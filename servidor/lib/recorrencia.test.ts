import { beforeEach, describe, expect, it, vi } from 'vitest';

type Linha = Record<string, unknown>;
const m = vi.hoisted(() => ({ tabelas: {} as Record<string, Record<string, unknown>[]>, eventos: [] as Record<string, unknown>[], cancelar: vi.fn() }));

/** Banco em memória com só o que estes fluxos usam, incluindo as chaves únicas. */
function banco() {
  const unicas: Record<string, string[]> = { pagamentos: ['id', 'chave_idempotencia'], pagamentos_gateway: ['chave_idempotencia'] };
  const from = (tabela: string) => {
    const linhas = (m.tabelas[tabela] ??= []);
    const filtros: Array<(l: Linha) => boolean> = [];
    let acao: { tipo: string; valores?: Linha; ignorar?: boolean } = { tipo: 'select' };
    const executar = (): { data: Linha[]; error: { code: string } | null } => {
      if (acao.tipo === 'insert' || acao.tipo === 'upsert') {
        const nova = { id: crypto.randomUUID(), criado_em: new Date().toISOString(), ...acao.valores };
        if (linhas.some((l) => (unicas[tabela] ?? []).some((c) => l[c] !== undefined && l[c] === (nova as Linha)[c]))) {
          return acao.ignorar ? { data: [], error: null } : { data: [], error: { code: '23505' } };
        }
        linhas.push(nova);
        return { data: [nova], error: null };
      }
      const achadas = linhas.filter((l) => filtros.every((f) => f(l)));
      if (acao.tipo === 'update') achadas.forEach((l) => Object.assign(l, acao.valores));
      return { data: achadas.map((l) => ({ ...l })), error: null };
    };
    const um = async () => {
      const r = executar();
      return { data: r.data[0] ?? null, error: r.error };
    };
    const q: Record<string, unknown> = {
      insert: (valores: Linha) => ((acao = { tipo: 'insert', valores }), q),
      upsert: (valores: Linha, o?: { ignoreDuplicates?: boolean }) => ((acao = { tipo: 'upsert', valores, ignorar: o?.ignoreDuplicates }), q),
      update: (valores: Linha) => ((acao = { tipo: 'update', valores }), q),
      eq: (c: string, v: unknown) => (filtros.push((l) => l[c] === v), q),
      neq: (c: string, v: unknown) => (filtros.push((l) => l[c] !== v), q),
      gt: (c: string, v: string) => (filtros.push((l) => String(l[c]) > v), q),
      in: (c: string, v: unknown[]) => (filtros.push((l) => v.includes(l[c])), q),
      is: (c: string, v: unknown) => (filtros.push((l) => (l[c] ?? null) === v), q),
      maybeSingle: um,
      single: um,
      then: (ok: (r: unknown) => unknown) => Promise.resolve(executar()).then(ok),
    };
    for (const nada of ['select', 'order', 'limit']) q[nada] = () => q;
    return q;
  };
  return { from };
}

vi.mock('./clienteServidor', () => ({ clienteServidor: () => banco() }));
vi.mock('./auditoria', () => ({ registrarEvento: async (e: Linha) => void m.eventos.push(e) }));
vi.mock('./clienteGateway', () => ({ carteiraDaFloxhub: async () => 'carteira-flox' }));
vi.mock('./cupom', () => ({ regraSplitVigente: async () => ({ valorFixoCentavos: 4500 }) }));
vi.mock('./asaas', async (original) => ({ ...(await original<object>()), carteiraEmissora: async () => 'outra', cancelarAssinaturaExterna: m.cancelar, cancelarAutorizacaoPix: m.cancelar }));

import { aplicarSituacaoDaRecorrencia, cancelarRecorrencias, encaminharCobranca, vincularRecorrencia } from './recorrencia';

const PEDIDO = '3f0c9a52-6a0e-4a57-9d0e-0c1f5a6b7c8d';
const futuro = (dias: number) => new Date(Date.now() + dias * 86_400_000).toISOString().slice(0, 10);
const tabela = (nome: string) => m.tabelas[nome] ?? [];

function preparar(recorrencia: Linha = {}) {
  m.eventos = [];
  m.cancelar.mockReset().mockResolvedValue(undefined);
  m.tabelas = {
    recorrencias: [
      { id: 'r1', pedido_id: PEDIDO, assinante_id: 'a1', metodo: 'cartao', valor_centavos: 12000, condicoes: { planoId: 'mensal', meses: 1, cobranca: 'recorrente' }, situacao: 'ativa', assinatura_externa: 'sub_1', primeira_cobranca: 'pay_1', autorizacao_externa: null, conciliacao: null, ...recorrencia },
    ],
    assinaturas: [{ id: 's1', assinante_id: 'a1', plano_id: 'mensal', situacao: 'ativa', inicio: futuro(-29), vencimento: futuro(2), recorrente: true }],
  };
}
const assinatura = () => tabela('assinaturas')[0]!;

describe('cobrança mensal automática', () => {
  beforeEach(() => preparar());

  it('o primeiro pagamento segue o caminho da compra, mesmo repetido', async () => {
    preparar({ primeira_cobranca: null, assinatura_externa: null });
    const aviso = { id: 'pay_1', subscription: 'sub_1', externalReference: `site:${PEDIDO}` };
    expect(await encaminharCobranca('PAYMENT_CONFIRMED', aviso)).toEqual({ caminho: 'normal', referencia: `site:${PEDIDO}` });
    expect(await encaminharCobranca('PAYMENT_RECEIVED', aviso)).toEqual({ caminho: 'normal', referencia: `site:${PEDIDO}` });
    expect(tabela('recorrencias')[0]).toMatchObject({ primeira_cobranca: 'pay_1', assinatura_externa: 'sub_1' });
  });

  it('o segundo mês soma um mês uma única vez e anota o repasse', async () => {
    const aviso = { id: 'pay_2', value: 120, subscription: 'sub_1', externalReference: `site:${PEDIDO}` };
    expect((await encaminharCobranca('PAYMENT_CONFIRMED', aviso)).caminho).toBe('tratado');
    const vencimento = assinatura().vencimento;
    expect(String(vencimento) > futuro(28)).toBe(true);
    expect((await encaminharCobranca('PAYMENT_RECEIVED', aviso)).caminho).toBe('tratado');
    expect(assinatura()).toMatchObject({ vencimento, recorrente: true, situacao: 'ativa' });
    expect(tabela('pagamentos')).toHaveLength(1);
    expect(tabela('pagamentos_gateway')).toHaveLength(1);
    expect(m.eventos.filter((e) => e.acao === 'repasse_devido')).toHaveLength(1);
  });

  it('com a divisão feita pelo provedor, não anota dívida', async () => {
    await encaminharCobranca('PAYMENT_CONFIRMED', { id: 'pay_2', value: 120, subscription: 'sub_1', split: [{ walletId: 'carteira-flox', fixedValue: 45 }] });
    expect(m.eventos).toHaveLength(0);
  });

  it('cartão recusado no segundo mês não mexe no mês já pago', async () => {
    expect((await encaminharCobranca('PAYMENT_OVERDUE', { id: 'pay_2', subscription: 'sub_1', externalReference: `site:${PEDIDO}` })).caminho).toBe('ignorado');
    expect(assinatura().vencimento).toBe(futuro(2));
  });

  it('estorno de um mês renovado encontra o pagamento dele', async () => {
    await encaminharCobranca('PAYMENT_CONFIRMED', { id: 'pay_2', value: 120, subscription: 'sub_1' });
    expect((await encaminharCobranca('PAYMENT_REFUNDED', { id: 'pay_2', subscription: 'sub_1' })).caminho).toBe('normal');
  });

  it('venda comum passa direto', async () => {
    expect(await encaminharCobranca('PAYMENT_RECEIVED', { id: 'pay_9', externalReference: 'site:11111111-1111-4111-8111-111111111111' })).toEqual({ caminho: 'normal' });
  });

  it('Pix automático só aparece ligado depois que o banco confirma a autorização', async () => {
    preparar({ metodo: 'pix', situacao: 'aguardando', autorizacao_externa: 'aut_1', assinatura_externa: null, primeira_cobranca: null, assinante_id: null, cliente_externo: 'cus_1' });
    assinatura().recorrente = false;
    // O primeiro Pix chega sem a nossa referência.
    expect(await encaminharCobranca('PAYMENT_RECEIVED', { id: 'pay_1', value: 120, billingType: 'PIX', customer: 'cus_1' })).toEqual({ caminho: 'normal', referencia: `site:${PEDIDO}` });
    await vincularRecorrencia(PEDIDO, 'a1');
    expect(assinatura().recorrente).toBe(false);
    await aplicarSituacaoDaRecorrencia('PIX_AUTOMATIC_RECURRING_AUTHORIZATION_ACTIVATED', { autorizacao: 'aut_1' });
    expect(assinatura().recorrente).toBe(true);
    await aplicarSituacaoDaRecorrencia('PIX_AUTOMATIC_RECURRING_AUTHORIZATION_CANCELLED', { autorizacao: 'aut_1' });
    expect(assinatura()).toMatchObject({ recorrente: false, situacao: 'ativa' });
  });

  it('cancelar para no provedor e mantém o acesso até o vencimento', async () => {
    await cancelarRecorrencias('a1');
    expect(m.cancelar).toHaveBeenCalledWith('sub_1');
    expect(assinatura()).toMatchObject({ recorrente: false, situacao: 'ativa', vencimento: futuro(2) });
    expect(tabela('recorrencias')[0]!.situacao).toBe('cancelada');
  });

  it('se o provedor falhar, nada aparece como cancelado', async () => {
    m.cancelar.mockRejectedValue(new Error('fora do ar'));
    await expect(cancelarRecorrencias('a1')).rejects.toThrow();
    expect(assinatura().recorrente).toBe(true);
    expect(tabela('recorrencias')[0]!.situacao).toBe('ativa');
  });
});
