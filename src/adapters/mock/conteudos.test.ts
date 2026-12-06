import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IDS } from '@/mocks/dados';
import { conteudos } from '@/mocks/conteudos';
import { fecharBanco } from '@/storage/bancoLocal';
import { distribuicaoMock, downloadsMock, usoMock } from './conteudos';

const MARIA = IDS.assinanteDemo;
const NOVO = 'assinante-sem-historico';

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
});
afterEach(() => vi.restoreAllMocks());

describe('distribuição simulada (RN-04)', () => {
  it('entrega o mesmo áudio o dia todo e preserva o histórico', async () => {
    const primeira = await distribuicaoMock.obterAudioDoDia(MARIA, '2026-12-06');
    const segunda = await distribuicaoMock.obterAudioDoDia(MARIA, '2026-12-06');
    expect(primeira.conteudoId).toBe('cont-atemp-5');
    expect(segunda).toEqual(primeira);
    const historico = await distribuicaoMock.listarHistorico(MARIA);
    expect(historico.map((d) => d.data).slice(0, 2)).toEqual(['2026-12-06', '2026-12-05']);
    expect(new Set(historico.map((d) => d.conteudoId)).size).toBe(historico.length);
  });

  it('assinantes diferentes recebem conteúdos diferentes no mesmo dia', async () => {
    const maria = await distribuicaoMock.obterAudioDoDia(MARIA, '2026-12-06');
    const novo = await distribuicaoMock.obterAudioDoDia(NOVO, '2026-12-06');
    expect(novo.conteudoId).toBe('cont-advento-1');
    expect(novo.conteudoId).not.toBe(maria.conteudoId);
  });

  it('nunca repete ao longo dos dias e fica sem inédito quando o acervo acaba', async () => {
    const vistos: Array<string | null> = [];
    for (let dia = 7; dia <= 24; dia++) vistos.push((await distribuicaoMock.obterAudioDoDia(MARIA, `2026-12-${String(dia).padStart(2, '0')}`)).conteudoId);
    const entregues = vistos.filter(Boolean);
    expect(new Set(entregues).size).toBe(entregues.length);
    expect(vistos.at(-1)).toBeNull();
    expect(entregues).toContain('cont-domingo'); // calendário de 13/12
  });
});

describe('uso pessoal e downloads', () => {
  it('guarda favoritos, progresso, práticas e humor por assinante', async () => {
    await usoMock.definirFavorito(MARIA, 'cont-pausa-fe', true);
    await usoMock.salvarProgresso(MARIA, { conteudoId: 'cont-pausa-fe', posicaoSegundos: 20, duracaoSegundos: 64, iniciadoEm: '2026-12-06T10:00:00Z', atualizadoEm: '2026-12-06T10:01:00Z', concluidoEm: null });
    await usoMock.registrarPratica(MARIA, { tipo: 'oracao_manha', conteudoId: 'cont-oracao-manha', data: '2026-12-06', realizadaEm: '2026-12-06T07:00:00Z' });
    await usoMock.salvarHumor(MARIA, { data: '2026-12-06', humor: 'bem', registradoEm: '2026-12-06T07:00:00Z' });
    expect(await usoMock.listarFavoritos(MARIA)).toEqual(['cont-pausa-fe']);
    expect((await usoMock.listarProgresso(MARIA))[0]).not.toHaveProperty('assinanteId');
    expect(await usoMock.listarPraticas(MARIA)).toHaveLength(1);
    expect((await usoMock.obterHumor(MARIA, '2026-12-06'))?.humor).toBe('bem');
    expect(await usoMock.listarFavoritos(NOVO)).toEqual([]);
    expect(await usoMock.obterHumor(NOVO, '2026-12-06')).toBeNull();
  });

  it('baixa o arquivo de verdade, informa o progresso e remove', async () => {
    const bytes = new Uint8Array(1000).fill(7);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(bytes, { headers: { 'content-length': '1000', 'content-type': 'audio/webm' } }));
    const conteudo = conteudos.find((c) => c.id === 'cont-pausa-fe');
    if (!conteudo) throw new Error('conteúdo de teste ausente');
    const fracoes: number[] = [];
    const pronto = await downloadsMock.baixar(MARIA, conteudo, { aoProgresso: (f) => fracoes.push(f), sinal: new AbortController().signal });
    expect(pronto).toMatchObject({ situacao: 'concluido', bytes: 1000 });
    expect(fracoes.at(-1)).toBe(1);
    expect((await downloadsMock.obterArquivo(MARIA, conteudo.id))?.size).toBe(1000);
    await downloadsMock.remover(MARIA, conteudo.id);
    expect(await downloadsMock.obterArquivo(MARIA, conteudo.id)).toBeNull();
    expect(await downloadsMock.listar(MARIA)).toEqual([]);
  });

  it('registra falha e interrupção sem fingir que o arquivo existe', async () => {
    const conteudo = conteudos.find((c) => c.id === 'cont-pausa-fe');
    if (!conteudo) throw new Error('conteúdo de teste ausente');
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('sem rede'));
    await expect(downloadsMock.baixar(MARIA, conteudo, { aoProgresso: () => undefined, sinal: new AbortController().signal })).rejects.toThrow();
    expect((await downloadsMock.listar(MARIA))[0]?.situacao).toBe('falha');
    const controle = new AbortController();
    controle.abort();
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new DOMException('cancelado', 'AbortError'));
    await expect(downloadsMock.baixar(MARIA, conteudo, { aoProgresso: () => undefined, sinal: controle.signal })).rejects.toThrow();
    expect((await downloadsMock.listar(MARIA))[0]?.situacao).toBe('interrompido');
    expect(await downloadsMock.obterArquivo(MARIA, conteudo.id)).toBeNull();
  });
});
