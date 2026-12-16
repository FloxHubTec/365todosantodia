/**
 * Credenciais das integrações: catálogo sem valor, motivo obrigatório, dica curta,
 * remoção, exclusividade do ADM Master e teste de conexão só na demonstração.
 */
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { funcoes, IDS } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import { ErroEditorial } from '@/types/erros';
import type { Operador } from './gestao';
import { obterIntegracoes, removerCredencial, salvarCredencial, testarIntegracao } from './integracoes';

const MASTER: Operador = { ctx: { perfil: 'master', administrador: null, funcoes }, autor: { id: IDS.usuarioMasterDemo, nome: 'Operação FloxHub' }, perfil: 'master' };
const CARLA: Operador = {
  ctx: { perfil: 'administrador', administrador: { id: IDS.administradorDemo, usuarioId: IDS.usuarioAdminDemo, situacao: 'ativo', funcaoIds: [IDS.funcaoFinanceiro], permissoesIndividuais: [] }, funcoes },
  autor: { id: IDS.usuarioAdminDemo, nome: 'Carla Mendes' },
  perfil: 'administrador',
};

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
});

describe('credenciais das integrações', () => {
  it('lista o catálogo sem devolver valor de segredo', async () => {
    const lista = await obterIntegracoes(MASTER);
    expect(lista.map((i) => i.chave)).toContain('asaas');
    expect(lista.flatMap((i) => i.campos).some((c) => 'valor' in c)).toBe(false);
    expect(lista.flatMap((i) => i.campos).every((c) => c.origem === 'nao_configurada' || c.origem === 'ambiente')).toBe(true);
  });

  it('exige valor e motivo ao salvar', async () => {
    await expect(salvarCredencial(MASTER, { servico: 'asaas', campo: 'api_key', valor: '', motivo: 'curto' })).rejects.toBeInstanceOf(ErroEditorial);
  });

  it('guarda no cofre mostrando só a dica e permite remover', async () => {
    const valor = 'chave-de-teste-com-mais-de-12';
    await salvarCredencial(MASTER, { servico: 'asaas', campo: 'api_key', valor, motivo: 'Configuração inicial do provedor' });

    const guardado = (await obterIntegracoes(MASTER)).find((i) => i.chave === 'asaas')?.campos.find((c) => c.campo === 'api_key');
    expect(guardado?.origem).toBe('banco');
    expect(guardado?.dica).toBe(valor.slice(-4));

    await removerCredencial(MASTER, { servico: 'asaas', campo: 'api_key', motivo: 'Retirada da chave de teste' });
    const removido = (await obterIntegracoes(MASTER)).find((i) => i.chave === 'asaas')?.campos.find((c) => c.campo === 'api_key');
    expect(removido?.origem).toBe('nao_configurada');
  });

  it('nega a administrador delegado: integrações é exclusivo do ADM Master', async () => {
    await expect(obterIntegracoes(CARLA)).rejects.toMatchObject({ motivo: 'sem_permissao' });
    await expect(salvarCredencial(CARLA, { servico: 'asaas', campo: 'api_key', valor: 'x', motivo: 'Tentativa sem permissão' })).rejects.toMatchObject({ motivo: 'sem_permissao' });
  });

  it('o teste de conexão na demonstração não sai do aparelho', async () => {
    const resultado = await testarIntegracao(MASTER, 'asaas');
    expect(resultado.ok).toBe(false);
    expect(resultado.mensagem).toMatch(/demonstração/);
  });
});
