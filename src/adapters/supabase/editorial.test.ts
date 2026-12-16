import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AutorEditorial } from '@/types';
import { editorialSupabase } from './editorial';

const { chamarServidor, enviarArquivo, listarAdmin } = vi.hoisted(() => ({
  chamarServidor: vi.fn(async () => ({ ok: true })),
  enviarArquivo: vi.fn(async () => ({ caminho: 'midia-1/1/audio.mp3' })),
  listarAdmin: vi.fn(async (_modulo: string, colecao: string): Promise<unknown[]> => {
    if (colecao === 'mensagens') return [['Bom dia', 'Boa noite']];
    if (colecao === 'alteracoes') {
      return [{ id: 'a1', em: '2026-12-15T10:00:00.000Z', tipo: 'conteudo', itemId: 'c1', acao: 'editar', resumo: 'Alterado', autor: { id: 'u1', nome: 'Carla', perfil: 'administrador' }, versao: null }];
    }
    return [];
  }),
}));

vi.mock('./servidor', () => ({
  chamarServidor,
  enviarArquivo,
}));

vi.mock('./auxiliares', () => ({
  uuid: () => '00000000-0000-4000-8000-0000000000aa',
  listarAdmin,
  clienteSupabase: {
    from: () => ({ select: () => ({ order: async () => ({ data: [], error: null }) }) }),
  },
}));

vi.mock('./catalogo', () => ({
  carregarCategorias: async () => [],
  carregarAutores: async () => [],
  conteudosSupabase: {
    listar: async () => [],
    listarJornadas: async () => [],
    listarMidias: async () => [],
    obterVitrine: async () => ({ areas: [], destaques: [], recomendados: [], novidades: [] }),
  },
}));

const autor: AutorEditorial = { id: 'u1', nome: 'Carla', perfil: 'administrador' };

beforeEach(() => {
  chamarServidor.mockClear();
  enviarArquivo.mockClear();
});

describe('adaptador editorial real', () => {
  it('lê as coleções administrativas e monta a última alteração por item', async () => {
    const base = await editorialSupabase.obterBase();
    expect(base.mensagens).toEqual(['Bom dia', 'Boa noite']);
    expect(base.atualizacoes['conteudo:c1']).toEqual({ em: '2026-12-15T10:00:00.000Z', por: 'Carla' });
    expect(base.conteudos).toEqual([]);
  });

  it('grava pelo servidor, com a alteração e a versão anterior', async () => {
    await editorialSupabase.salvar('conteudo', 'c1', { id: 'c1', titulo: 'Novo' }, { acao: 'editar', resumo: 'Alterado', autor, versionarAnterior: { versao: 1, dados: { id: 'c1' } } });

    expect(chamarServidor).toHaveBeenCalledTimes(1);
    const [, caminho, corpo] = chamarServidor.mock.calls[0] as unknown as [unknown, string, Record<string, unknown>];
    expect(caminho).toBe('/api/escrita');
    expect(corpo.entidade).toBe('conteudo');
    expect(corpo.dados).toEqual({ id: 'c1', titulo: 'Novo' });
    const historico = corpo.historico as { alteracao: Record<string, unknown>; versaoAnterior: Record<string, unknown> };
    expect(historico.alteracao).toMatchObject({ tipo: 'conteudo', itemId: 'c1', acao: 'editar', resumo: 'Alterado', autor, versao: 1 });
    expect(historico.versaoAnterior).toMatchObject({ tipo: 'conteudo', itemId: 'c1', versao: 1 });
  });

  it('remove pelo servidor e registra a alteração', async () => {
    await editorialSupabase.remover('midia', 'm1', { resumo: 'Removida', autor });
    const [, caminho, corpo] = chamarServidor.mock.calls[0] as unknown as [unknown, string, Record<string, unknown>];
    expect(caminho).toBe('/api/escrita');
    expect(corpo).toMatchObject({ entidade: 'midia', remover: true, id: 'm1' });
  });

  it('envia o arquivo e devolve o caminho protegido', async () => {
    const caminho = await editorialSupabase.guardarArquivo('m1', 1, { nome: 'audio.mp3', tipo: 'audio/mpeg', tamanhoBytes: 10, conteudo: new ArrayBuffer(10) });
    expect(caminho).toBe('midia-1/1/audio.mp3');
    expect(enviarArquivo).toHaveBeenCalledWith(expect.anything(), '/api/midias/upload', expect.objectContaining({ nome: 'audio.mp3' }), { midiaId: 'm1', versao: '1' });
  });
});
