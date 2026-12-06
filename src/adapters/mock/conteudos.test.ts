import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IDS } from '@/mocks/dados';
import { conteudos } from '@/mocks/conteudos';
import { fecharBanco } from '@/storage/bancoLocal';
import { conteudosMock, diagnosticoMock, distribuicaoMock, downloadsMock, usoMock } from './conteudos';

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

describe('acervo do PROMPT 06: publicação, coleções e mídias', () => {
  it('programado, rascunho e despublicado ficam fora; a pré-visualização os inclui', async () => {
    const ids = (await conteudosMock.listar({})).map((c) => c.id);
    for (const id of ['cont-programado-natal', 'cont-rascunho', 'cont-incompleto', 'cont-despublicado']) expect(ids).not.toContain(id);
    expect(await conteudosMock.obter('cont-rascunho')).toBeNull();
    expect((await conteudosMock.obter('cont-rascunho', { incluirNaoPublicados: true }))?.statusEditorial).toBe('rascunho');
    expect(await conteudosMock.obterJornada('serie-de-natal')).toBeNull();
    expect((await conteudosMock.obterJornada('serie-de-natal', { incluirNaoPublicados: true }))?.statusEditorial).toBe('programado');
    expect((await conteudosMock.listarJornadas({ incluirNaoPublicados: true })).map((j) => j.id)).toContain('jor-serie-natal');
  });

  it('a vitrine descarta referências ainda não publicadas', async () => {
    const vitrine = await conteudosMock.obterVitrine();
    expect(vitrine.areas.map((a) => a.titulo)).toHaveLength(7);
    expect(vitrine.destaques.map((r) => r.id)).not.toContain('jor-serie-natal');
    expect(vitrine.destaques.length).toBeGreaterThan(0);
  });

  it('itens só de coleção não aparecem soltos, mas abrem pela aula', async () => {
    expect((await conteudosMock.listar({})).map((c) => c.id)).not.toContain('cont-aula-falar');
    expect((await conteudosMock.listar({ ids: ['cont-aula-falar'] })).map((c) => c.id)).toEqual(['cont-aula-falar']);
    const aula = await conteudosMock.obterEtapa('aula-familia-3');
    expect(aula?.jornada.slug).toBe('conversar-melhor-em-familia');
    expect(aula?.etapa.conteudoIds).toContain('cont-aula-falar');
  });

  it('um mesmo áudio aparece em vários lugares sem duplicar o cadastro', async () => {
    const espiritualidade = await conteudosMock.listar({ modulo: 'espiritualidade' });
    const mente = await conteudosMock.listar({ modulo: 'mente' });
    const audios = await conteudosMock.listar({ biblioteca: 'audios' });
    for (const lista of [espiritualidade, mente, audios]) expect(lista.filter((c) => c.id === 'cont-perdao')).toHaveLength(1);
    expect(conteudos.filter((c) => c.id === 'cont-perdao')).toHaveLength(1);
    const midias = await conteudosMock.listarMidias();
    expect(new Set(midias.map((m) => m.id)).size).toBe(midias.length);
    // Vários conteúdos apontam para o mesmo arquivo de vídeo.
    expect(conteudos.filter((c) => c.midiaId === 'midia-video-escola').length).toBeGreaterThan(1);
  });

  it('participação e anotação ficam separadas por pessoa', async () => {
    const p = { jornadaId: 'jor-serie-fe', iniciadaEm: '2026-12-06T09:00:00-03:00', atualizadoEm: '2026-12-06T09:00:00-03:00', ultimaEtapaId: 'aula-fe-1', etapasConcluidas: {}, concluidaEm: null };
    await usoMock.salvarParticipacao(MARIA, p);
    await usoMock.salvarAnotacao(MARIA, { etapaId: 'aula-fe-1', texto: 'Anotação privada', atualizadoEm: p.atualizadoEm });
    expect(await usoMock.listarParticipacoes(MARIA)).toEqual([p]);
    expect(await usoMock.listarParticipacoes(NOVO)).toEqual([]);
    expect((await usoMock.obterAnotacao(MARIA, 'aula-fe-1'))?.texto).toBe('Anotação privada');
    expect(await usoMock.obterAnotacao(NOVO, 'aula-fe-1')).toBeNull();
  });

  it('ocorrências técnicas guardam só códigos', async () => {
    await diagnosticoMock.registrar({ tipo: 'falha_reproducao', assinanteId: MARIA, planoId: null, conteudoId: 'cont-aula-ouvir', jornadaId: null, codigo: 'video_4', online: true, ocorridaEm: '2026-12-06T09:00:00-03:00' });
    const lista = await diagnosticoMock.listar(MARIA);
    expect(lista).toHaveLength(1);
    expect(Object.keys(lista[0] ?? {}).sort()).toEqual(['assinanteId', 'codigo', 'conteudoId', 'jornadaId', 'ocorridaEm', 'online', 'planoId', 'tipo']);
  });
});
