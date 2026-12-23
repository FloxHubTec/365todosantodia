import { beforeEach, describe, expect, it, vi } from 'vitest';

interface Chamada { tabela: string; operacao: string; valores?: Record<string, unknown> }
const estado = vi.hoisted(() => ({ chamadas: [] as Chamada[], auth: [] as Array<Record<string, unknown>>, eventos: [] as Array<Record<string, unknown>>, rpc: [] as unknown[], conta: null as Record<string, unknown> | null }));

vi.mock('./recorrencia', () => ({ cancelarRecorrencias: async () => undefined }));
vi.mock('./auditoria', () => ({ registrarEvento: async (e: Record<string, unknown>) => void estado.eventos.push(e) }));
vi.mock('./clienteServidor', () => ({
  clienteServidor: () => ({
    from: (tabela: string) => {
      const cadeia = (resultado: unknown): Record<string, unknown> => {
        const c: Record<string, unknown> = { error: null, data: resultado };
        c.eq = () => c;
        c.neq = () => c;
        c.maybeSingle = async () => ({ data: resultado, error: null });
        return c;
      };
      return {
        select: () => cadeia(tabela === 'usuarios' ? estado.conta : { id: `${tabela}-1` }),
        update: (valores: Record<string, unknown>) => (estado.chamadas.push({ tabela, operacao: 'update', valores }), cadeia(null)),
        delete: () => (estado.chamadas.push({ tabela, operacao: 'delete' }), cadeia(null)),
      };
    },
    rpc: async (nome: string, dados: unknown) => (estado.rpc.push([nome, dados]), { error: null }),
    auth: { admin: { updateUserById: async (_id: string, dados: Record<string, unknown>) => (estado.auth.push(dados), { error: null }) } },
  }),
}));

import type { ContaAutenticada } from './conta';
import { mudarConta, recusaDaAcao } from './gestaoContas';

const MASTER = { usuario: { id: 'm1', email: 'm@x.com' }, tipo: 'master', nome: 'Master', token: '' } as ContaAutenticada;
const PESSOA = { id: 'u1', email: 'Ana@x.com', tipo: 'assinante', situacao: 'ativo' };
const MOTIVO = 'Pedido da própria pessoa';

beforeEach(() => {
  estado.chamadas = [];
  estado.auth = [];
  estado.eventos = [];
  estado.rpc = [];
  estado.conta = { ...PESSOA };
});

describe('recusas', () => {
  it('protege o ADM Master, a própria conta', () => {
    expect(recusaDaAcao({ ...PESSOA, tipo: 'master' }, 'm1', 'suspender', '')).toMatch(/Master/);
    expect(recusaDaAcao({ ...PESSOA, id: 'm1' }, 'm1', 'suspender', '')).toMatch(/própria/);
    expect(recusaDaAcao(null, 'm1', 'excluir', '')).toMatch(/não existe/);
  });
  it('só exclui com o e-mail digitado', async () => {
    await expect(mudarConta(MASTER, 'u1', 'excluir', MOTIVO, 'outra@x.com')).rejects.toMatchObject({ codigo: 'DADOS_INVALIDOS' });
    expect(estado.chamadas).toEqual([]);
    expect(estado.auth).toEqual([]);
    expect(estado.rpc).toEqual([]);
  });
});

describe('ações', () => {
  it('suspender bloqueia a entrada e não apaga nada', async () => {
    await mudarConta(MASTER, 'u1', 'suspender', MOTIVO, '');
    expect(estado.auth).toEqual([{ ban_duration: '876000h' }]);
    expect(estado.chamadas.filter((c) => c.operacao === 'delete')).toEqual([]);
    expect(estado.chamadas).toContainEqual({ tabela: 'usuarios', operacao: 'update', valores: { situacao: 'suspenso' } });
    expect(estado.eventos[0]).toMatchObject({ acao: 'conta_suspender', alvoUsuarioId: 'u1' });
  });
  it('liberar desfaz o bloqueio', async () => {
    estado.conta = { ...PESSOA, situacao: 'suspenso' };
    await mudarConta(MASTER, 'u1', 'liberar', MOTIVO, '');
    expect(estado.auth).toEqual([{ ban_duration: 'none' }]);
    expect(estado.chamadas).toContainEqual({ tabela: 'administradores', operacao: 'update', valores: { situacao: 'ativo' } });
  });
  it('excluir apaga no banco pela função única e não registra dado pessoal', async () => {
    await mudarConta(MASTER, 'u1', 'excluir', MOTIVO, ' ana@X.com ');
    expect(estado.rpc).toEqual([['excluir_conta', { p_usuario: 'u1' }]]);
    expect(estado.chamadas).toEqual([]);
    expect(estado.eventos[0]).toMatchObject({ acao: 'conta_excluir', alvoUsuarioId: null });
    expect(JSON.stringify(estado.eventos)).not.toMatch(/ana@x/i);
  });
});
