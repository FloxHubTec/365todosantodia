import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fecharBanco, VERSAO_BANCO } from './bancoLocal';
import { contarPendentes, listarPendentes } from './filaSincronizacao';
import { lerPreferencia, removerPreferencia, salvarPreferencia } from './preferenciasLocais';
import { criarRepositorioLocal } from './repositorioLocal';

interface Nota {
  texto: string;
}

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
});
afterEach(() => vi.restoreAllMocks());

describe('repositório local (IndexedDB)', () => {
  it('salva, versiona, lista e remove registros por coleção', async () => {
    const notas = criarRepositorioLocal<Nota>('notas');
    const outras = criarRepositorioLocal<Nota>('outras');

    const v1 = await notas.salvar('a', { texto: 'primeira' });
    expect(v1).toMatchObject({ id: 'a', versao: 1, sincronizacao: 'pendente' });
    const v2 = await notas.salvar('a', { texto: 'editada' });
    expect(v2.versao).toBe(2);
    await outras.salvar('a', { texto: 'outra coleção' });

    expect((await notas.obter('a'))?.dados.texto).toBe('editada');
    expect(await notas.listar()).toHaveLength(1);

    await notas.remover('a');
    expect(await notas.obter('a')).toBeNull();
    expect(await outras.obter('a')).not.toBeNull();
  });

  it('registra cada gravação na fila de sincronização', async () => {
    const notas = criarRepositorioLocal<Nota>('notas');
    await notas.salvar('a', { texto: '1' });
    await notas.salvar('b', { texto: '2' });
    await notas.remover('a');
    const fila = await listarPendentes();
    expect(fila.map((o) => [o.registroId, o.tipo])).toEqual([
      ['a', 'salvar'],
      ['b', 'salvar'],
      ['a', 'remover'],
    ]);
    expect(await contarPendentes()).toBe(3);
  });

  it('tem esquema versionado', () => {
    expect(VERSAO_BANCO).toBeGreaterThanOrEqual(1);
  });

  it('informa falta de IndexedDB com mensagem para a pessoa', async () => {
    await fecharBanco();
    // @ts-expect-error simulação de navegador sem IndexedDB
    delete globalThis.indexedDB;
    await expect(criarRepositorioLocal('notas').listar()).rejects.toMatchObject({
      mensagemUsuario: 'Este navegador não permite salvar informações no dispositivo.',
    });
  });
});

describe('preferências locais', () => {
  const ehTexto = (v: unknown): v is string => typeof v === 'string';

  it('lê, grava com prefixo versionado e remove', () => {
    expect(salvarPreferencia('teste', 'valor')).toBe(true);
    expect(localStorage.getItem('365tsd.v1.teste')).toBe('"valor"');
    expect(lerPreferencia('teste', ehTexto)).toBe('valor');
    removerPreferencia('teste');
    expect(lerPreferencia('teste', ehTexto)).toBeNull();
  });

  it('descarta valor inválido ou corrompido', () => {
    localStorage.setItem('365tsd.v1.teste', '{quebrado');
    expect(lerPreferencia('teste', ehTexto)).toBeNull();
    localStorage.setItem('365tsd.v1.teste', '42');
    expect(lerPreferencia('teste', ehTexto)).toBeNull();
  });

  it('retorna falso quando o navegador recusa gravar', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });
    expect(salvarPreferencia('teste', 'valor')).toBe(false);
  });
});
