import { beforeEach, describe, expect, it, vi } from 'vitest';

const podeNoServidor = vi.hoisted(() => vi.fn());
const banco = vi.hoisted(() => new Map<string, Record<string, unknown>>());
vi.mock('./autorizacaoAdministrativa', async () => {
  const { ErroApi } = await import('./erros');
  return {
    exigirPermissaoNoServidor: async (_c: unknown, modulo: string, acoes: string[]) => {
      if (!acoes.some((acao) => podeNoServidor(`${modulo}:${acao}`))) throw new ErroApi('SEM_PERMISSAO', 'Sem permissão.');
    },
  };
});
vi.mock('./clienteServidor', () => ({
  clienteServidor: () => ({
    from: () => {
      const filtros: Record<string, string> = {};
      const chave = () => `${filtros.modulo}/${filtros.colecao}/${filtros.registro_id}`;
      const gravar = async (l: Record<string, unknown>) => {
        banco.set(`${l.modulo}/${l.colecao}/${l.registro_id}`, l.dados as Record<string, unknown>);
        return { error: null };
      };
      const consulta = {
        select: () => consulta,
        delete: () => ((filtros.apagar = 'sim'), consulta),
        eq: (campo: string, valor: string) => ((filtros[campo] = valor), consulta),
        limit: async () => ({ data: [], error: null }),
        maybeSingle: async () => ({ data: banco.has(chave()) ? { dados: banco.get(chave()) } : null, error: null }),
        insert: gravar,
        upsert: gravar,
        then: (ok: (r: { error: null }) => void) => {
          if (filtros.apagar) banco.delete(chave());
          ok({ error: null });
        },
      };
      return consulta;
    },
  }),
}));
vi.mock('./conta', () => ({ assinanteDaConta: async () => ({ id: 'assinante-1', nome: 'Ana' }) }));

import type { ContaAutenticada } from './conta';
import { removerDaColecao, salvarColecao } from './escritaColecoes';

const equipe = { tipo: 'administrador', nome: 'Rairany', token: '', usuario: { id: 'u1', email: null } } as ContaAutenticada;
const permitir = (...lista: string[]) => podeNoServidor.mockImplementation((p: string) => lista.includes(p));
const salvar = (modulo: string, colecao: string, registro: Record<string, unknown>) => salvarColecao(equipe, { modulo, colecao, registro });
const negado = { codigo: 'SEM_PERMISSAO' };
const invalido = { codigo: 'DADOS_INVALIDOS' };

describe('escrita das coleções de gestão', () => {
  beforeEach(() => {
    banco.clear();
    podeNoServidor.mockReset();
  });

  it('cria cupom só como rascunho e exige gerenciar para ativar, sem mudar o valor junto', async () => {
    permitir('cupons:criar', 'cupons:editar');
    await expect(salvar('financeiro', 'cupons', { id: 'c1', status: 'ativo', valor: 1000 })).rejects.toMatchObject(invalido);
    await salvar('financeiro', 'cupons', { id: 'c1', status: 'rascunho', valor: 1000 });
    await expect(salvar('financeiro', 'cupons', { id: 'c1', status: 'ativo', valor: 1000 })).rejects.toMatchObject(negado);
    permitir('cupons:gerenciar');
    await salvar('financeiro', 'cupons', { id: 'c1', status: 'ativo', valor: 9900 });
    expect(banco.get('financeiro/cupons/c1')).toMatchObject({ status: 'ativo', valor: 1000, atualizadoPor: 'Rairany' });
    permitir('cupons:editar');
    await expect(salvar('financeiro', 'cupons', { id: 'c1', status: 'ativo', valor: 5 })).rejects.toMatchObject(invalido);
  });

  it('grava a observação com a autoria da sessão e protege a que é só da FloxHub', async () => {
    permitir('observacoes:criar', 'observacoes:editar');
    await salvar('crm', 'observacoes', { id: 'o1', visibilidade: 'equipe', autor: { id: 'outro', nome: 'Outro' } });
    expect(banco.get('crm/observacoes/o1')).toMatchObject({ autor: { id: 'u1', nome: 'Rairany' } });
    await expect(salvar('crm', 'observacoes', { id: 'o2', visibilidade: 'floxhub' })).rejects.toMatchObject(negado);
    banco.set('crm/observacoes/o3', { id: 'o3', visibilidade: 'floxhub' });
    await expect(salvar('crm', 'observacoes', { id: 'o3', visibilidade: 'equipe' })).rejects.toMatchObject(negado);
  });

  it('não ativa automação sem gerenciar e guarda a versão', async () => {
    permitir('automacoes:criar', 'automacoes:editar');
    await expect(salvar('automacoes', 'automacoes', { id: 'a1', status: 'ativa', gatilho: 'x' })).rejects.toMatchObject(negado);
    await salvar('automacoes', 'automacoes', { id: 'a1', status: 'rascunho', gatilho: 'x', versao: 1 });
    await expect(salvar('automacoes', 'automacoes', { id: 'a1', status: 'ativa', gatilho: 'envio_avulso' })).rejects.toMatchObject(negado);
    expect([...banco.keys()].filter((c) => c.startsWith('automacoes/versoes_automacoes/'))).toHaveLength(1);
  });

  it('não altera histórico e deixa ajuste financeiro só com o Master', async () => {
    permitir('transacoes:gerenciar');
    await salvar('financeiro', 'historico', { id: 'h1', acao: 'cobranca_cancelada', por: 'Outro' });
    expect(banco.get('financeiro/historico/h1')).toMatchObject({ por: 'Rairany' });
    await expect(salvar('financeiro', 'historico', { id: 'h1', acao: 'cobranca_cancelada' })).rejects.toMatchObject(invalido);
    await expect(salvar('financeiro', 'historico', { id: 'h2', acao: 'ajuste_registrado' })).rejects.toMatchObject(negado);
    await expect(salvar('financeiro', 'ajustes', { id: 'j1' })).rejects.toMatchObject(negado);
  });

  it('recusa coleções fora da lista, inclusive as de governança', async () => {
    podeNoServidor.mockReturnValue(true);
    await expect(salvar('governanca', 'modulos_desativados', { id: 'principal' })).rejects.toMatchObject(invalido);
    await expect(salvar('automacoes', 'versoes_automacoes', { id: 'v' })).rejects.toMatchObject(invalido);
    await expect(removerDaColecao(equipe, { modulo: 'financeiro', colecao: 'cupons', id: 'c1' })).rejects.toMatchObject(invalido);
  });

  it('remove segmento só com excluir', async () => {
    banco.set('crm/segmentos/s1', { id: 's1' });
    permitir('segmentos:editar');
    await expect(removerDaColecao(equipe, { modulo: 'crm', colecao: 'segmentos', id: 's1' })).rejects.toMatchObject(negado);
    permitir('segmentos:excluir');
    await removerDaColecao(equipe, { modulo: 'crm', colecao: 'segmentos', id: 's1' });
    expect(banco.size).toBe(0);
  });

  it('a pessoa registra só o próprio consentimento', async () => {
    permitir();
    await salvar('automacoes', 'consentimentos', { id: 'k1', assinanteId: 'assinante-1' });
    await expect(salvar('automacoes', 'consentimentos', { id: 'k2', assinanteId: 'assinante-2' })).rejects.toMatchObject(negado);
  });
});
