import { beforeEach, describe, expect, it, vi } from 'vitest';

const chamadas: { tabela: string; op: string; valor?: unknown }[] = [];
vi.mock('./clienteServidor', () => ({
  clienteServidor: () => ({
    from: (tabela: string) => ({
      upsert: async (valor: unknown) => (chamadas.push({ tabela, op: 'upsert', valor }), { error: null }),
      delete: () => ({ gte: async () => (chamadas.push({ tabela, op: 'delete' }), { error: null }) }),
    }),
  }),
}));

const { salvarEntidade } = await import('./escritaAdministrativa');

describe('mensagens do dia', () => {
  beforeEach(() => {
    chamadas.length = 0;
  });

  it('guarda a lista do painel e substitui a tabela que o aplicativo lê, na mesma ordem', async () => {
    await salvarEntidade('mensagens', [' Primeira. ', '', 'Segunda.'] as never);
    expect(chamadas[0]).toMatchObject({ tabela: 'dados_administrativos', op: 'upsert', valor: { colecao: 'mensagens', dados: ['Primeira.', 'Segunda.'] } });
    expect(chamadas[1]).toEqual({ tabela: 'mensagens_acolhimento', op: 'delete' });
    expect(chamadas[2]).toEqual({ tabela: 'mensagens_acolhimento', op: 'upsert', valor: [{ ordem: 1, texto: 'Primeira.' }, { ordem: 2, texto: 'Segunda.' }] });
  });

  it('recusa mensagem acima de 280 caracteres sem gravar nada', async () => {
    await expect(salvarEntidade('mensagens', ['a'.repeat(281)] as never)).rejects.toThrow(/280/);
    expect(chamadas).toHaveLength(0);
  });
});
