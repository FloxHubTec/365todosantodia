import { beforeEach, describe, expect, it, vi } from 'vitest';
import { distribuicaoSupabase } from './distribuicao';

const estado = vi.hoisted(() => ({
  pessoais: new Map<string, unknown>(),
  calendario: [] as unknown[],
  falhar: false,
}));

vi.mock('./cliente', () => {
  const tabelas: Record<string, unknown> = {
    assinantes: { usuario_id: 'u1' },
    assinaturas: { plano_id: 'p1' },
    usuarios: { tipo: 'assinante', situacao: 'ativo' },
  };
  const consulta = (tabela: string) => {
    const elo: Record<string, unknown> = {};
    for (const nome of ['select', 'eq', 'order', 'limit']) elo[nome] = () => elo;
    elo.maybeSingle = async () => ({ data: tabelas[tabela] ?? null, error: null });
    elo.upsert = async (linha: { registro_id: string; dados: unknown }, opcoes: { ignoreDuplicates?: boolean }) => {
      if (estado.falhar) throw new Error('sem conexão');
      if (!opcoes.ignoreDuplicates || !estado.pessoais.has(linha.registro_id)) estado.pessoais.set(linha.registro_id, linha.dados);
      return { error: null };
    };
    return elo;
  };
  return { clienteSupabase: { from: consulta } };
});

vi.mock('./auxiliares', async () => ({
  clienteSupabase: (await import('./cliente')).clienteSupabase,
  titularDe: async () => 'u1',
  obterPessoal: async (_c: string, _t: string, id: string) => estado.pessoais.get(id) ?? null,
  listarPessoais: async () => [...estado.pessoais.values()],
  obterAdmin: async () => null,
  listarAdmin: async (modulo: string, colecao: string) => (modulo === 'editorial' && colecao === 'calendario_audio' ? estado.calendario : []),
  salvarAdmin: async () => undefined,
  salvarPessoal: async () => undefined,
}));

vi.mock('./catalogo', () => {
  const audio = (id: string, dataProducao: string) => ({
    id, dataProducao, statusEditorial: 'publicado', dataPublicacao: '2026-12-01', validadeAte: null, indisponivel: false,
    espacos: ['audio_do_dia'], planosAutorizados: [], categoriaId: 'c', categoriasSecundarias: [], classificacaoTemporal: 'atemporal', reutilizavel: true,
  });
  return { conteudosSupabase: { listar: async () => [audio('a1', '2026-12-01'), audio('a2', '2026-12-02'), audio('a3', '2026-12-03')] } };
});

const ouvir = async (data: string, opcoes = {}) => (await distribuicaoSupabase.obterAudioDoDia('s1', data, opcoes)).conteudoId;

describe('áudio do dia no banco real', () => {
  beforeEach(() => {
    estado.pessoais.clear();
    estado.calendario = [];
    estado.falhar = false;
  });

  it('entrega um áudio novo a cada dia e mantém o mesmo durante o dia', async () => {
    expect(await ouvir('2026-12-24')).toBe('a1');
    expect(await ouvir('2026-12-24')).toBe('a1');
    expect(await ouvir('2026-12-25')).toBe('a2');
    expect(await ouvir('2026-12-26')).toBe('a3');
    expect(await ouvir('2026-12-27')).toBeNull();
  });

  it('respeita o áudio que a equipe programou para a data', async () => {
    estado.calendario = [[{ data: '2026-12-24', espaco: 'audio_do_dia', conteudoId: 'a3' }]];
    expect(await ouvir('2026-12-24')).toBe('a3');
  });

  it('não grava nada na visualização de suporte', async () => {
    await ouvir('2026-12-24', { simular: true });
    expect(estado.pessoais.size).toBe(0);
  });

  it('entrega o áudio mesmo quando o registro falha', async () => {
    estado.falhar = true;
    expect(await ouvir('2026-12-24')).toBe('a1');
  });
});
