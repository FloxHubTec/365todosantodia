/**
 * PROMPT 15 · Regras puras de sincronização futura: nada é sobrescrito em silêncio; edição e
 * exclusão concorrentes, duplicidade, versão desatualizada e operação atrasada.
 */
import { describe, expect, it } from 'vitest';
import { decidirDownloadAutomatico, downloadsVencidos, ESPACO_MINIMO_BYTES, porTamanho } from './downloadAutomatico';
import { compararVersoes, proximaTentativa, type VersaoRegistro } from './sincronizacao';

const v = (versao: number, impressao: string, excluido = false): VersaoRegistro => ({ id: 'r1', versao, atualizadoEm: `2026-12-0${Math.min(versao, 9)}T12:00:00.000Z`, excluido, impressao });

describe('conflitos de sincronização (seção 19)', () => {
  it('só um lado mudou desde a base: esse lado vence', () => {
    expect(compararVersoes(v(2, 'b'), v(1, 'a'), v(1, 'a'))).toEqual({ acao: 'enviar' });
    expect(compararVersoes(v(1, 'a'), v(2, 'c'), v(1, 'a'))).toEqual({ acao: 'receber' });
    expect(compararVersoes(v(1, 'a'), v(1, 'a'), v(1, 'a'))).toEqual({ acao: 'nada' });
  });

  it('alteração do mesmo registro nos dois aparelhos guarda as duas versões', () => {
    expect(compararVersoes(v(2, 'b'), v(2, 'c'), v(1, 'a'))).toMatchObject({ acao: 'conflito', motivo: 'edicao_concorrente' });
  });

  it('exclusão concorrente nunca apaga em silêncio', () => {
    expect(compararVersoes(v(2, 'a', true), v(2, 'c'), v(1, 'a'))).toMatchObject({ acao: 'conflito', motivo: 'exclusao_concorrente' });
    expect(compararVersoes(v(2, 'b'), null, v(1, 'a'))).toMatchObject({ acao: 'conflito', motivo: 'exclusao_concorrente' });
  });

  it('o mesmo registro criado nos dois lados vira uma cópia só', () => {
    expect(compararVersoes(v(1, 'x'), v(1, 'x'), null)).toMatchObject({ acao: 'duplicidade' });
  });

  it('registro novo só aqui é enviado; só lá é recebido', () => {
    expect(compararVersoes(v(1, 'x'), null, null)).toEqual({ acao: 'enviar' });
    expect(compararVersoes(null, v(1, 'x'), null)).toEqual({ acao: 'receber' });
    expect(compararVersoes(null, null, null)).toEqual({ acao: 'nada' });
  });

  it('versão desatualizada neste aparelho vira conflito', () => {
    expect(compararVersoes(v(1, 'b'), v(4, 'c'), v(3, 'a'))).toMatchObject({ acao: 'conflito', motivo: 'versao_desatualizada' });
  });

  it('falha parcial ou operação atrasada tenta de novo com espera crescente, até uma hora', () => {
    const agora = new Date('2026-12-08T12:00:00.000Z');
    const minutos = (t: number) => (proximaTentativa(t, agora).getTime() - agora.getTime()) / 60_000;
    expect([0, 1, 2, 3, 10].map(minutos)).toEqual([1, 2, 4, 8, 60]);
  });
});

describe('download automático e limpeza (seções 13 a 15)', () => {
  const base = {
    preferencias: { automaticoAudioDiario: true, somenteWifi: false, removerAposDias: null },
    conteudo: { id: 'c1', permiteDownload: true, arquivoUrl: '/midias-demo/a.mp3' },
    jaBaixado: false,
    online: true,
    tipoConexao: null,
    espacoLivre: null,
    somenteLeitura: false,
  };

  it('baixa só com a opção ligada, conteúdo permitido, internet e sem cópia guardada', () => {
    expect(decidirDownloadAutomatico(base)).toEqual({ baixar: true, motivo: null });
    expect(decidirDownloadAutomatico({ ...base, preferencias: { ...base.preferencias, automaticoAudioDiario: false } }).motivo).toBe('desligado');
    expect(decidirDownloadAutomatico({ ...base, conteudo: null }).motivo).toBe('sem_conteudo');
    expect(decidirDownloadAutomatico({ ...base, conteudo: { ...base.conteudo, permiteDownload: false } }).motivo).toBe('nao_permitido');
    expect(decidirDownloadAutomatico({ ...base, jaBaixado: true }).motivo).toBe('ja_baixado');
    expect(decidirDownloadAutomatico({ ...base, online: false }).motivo).toBe('sem_internet');
    expect(decidirDownloadAutomatico({ ...base, somenteLeitura: true }).motivo).toBe('sessao_de_leitura');
  });

  it('"só no Wi-Fi" só vale com informação confiável do navegador', () => {
    const wifi = { ...base, preferencias: { ...base.preferencias, somenteWifi: true } };
    expect(decidirDownloadAutomatico(wifi).motivo).toBe('conexao_desconhecida');
    expect(decidirDownloadAutomatico({ ...wifi, tipoConexao: 'cellular' }).motivo).toBe('sem_wifi');
    expect(decidirDownloadAutomatico({ ...wifi, tipoConexao: 'wifi' }).baixar).toBe(true);
  });

  it('não ocupa um aparelho quase cheio', () => {
    expect(decidirDownloadAutomatico({ ...base, espacoLivre: ESPACO_MINIMO_BYTES - 1 }).motivo).toBe('pouco_espaco');
    expect(decidirDownloadAutomatico({ ...base, espacoLivre: ESPACO_MINIMO_BYTES * 4 }).baixar).toBe(true);
  });

  it('downloads antigos: só concluídos, mais velhos que o prazo; maiores primeiro', () => {
    const agora = new Date('2026-12-08T12:00:00.000Z');
    const r = (id: string, dias: number, bytes: number, situacao: 'concluido' | 'falha' = 'concluido') => ({ conteudoId: id, situacao, bytes, baixadoEm: new Date(agora.getTime() - dias * 86_400_000).toISOString() });
    const lista = [r('a', 40, 10), r('b', 10, 30), r('c', 100, 20, 'falha')];
    expect(downloadsVencidos(lista, 30, agora).map((x) => x.conteudoId)).toEqual(['a']);
    expect(downloadsVencidos(lista, null, agora)).toEqual([]);
    expect(porTamanho(lista).map((x) => x.conteudoId)).toEqual(['b', 'c', 'a']);
  });
});
