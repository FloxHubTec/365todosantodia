import { describe, expect, it } from 'vitest';
import { conteudos, jornadas } from '@/mocks/conteudos';
import type { ProgressoConteudo } from '@/types';
import { INDICADORES, fracaoDoConteudo, montarRegistros, resumirJornada, tempoDeParticipacao } from './jornada365';

const AGORA = new Date('2026-12-07T12:00:00-03:00');
const audio = conteudos.find((c) => c.tipoMidia === 'audio');
const texto = conteudos.find((c) => c.tipoMidia === 'texto');
const travessia = jornadas.find((j) => j.tipo === 'travessia' && j.etapas.length > 1);

function progresso(id: string, em: string, concluido: boolean): ProgressoConteudo {
  return { conteudoId: id, posicaoSegundos: concluido ? 300 : 60, duracaoSegundos: 300, iniciadoEm: em, atualizadoEm: em, concluidoEm: concluido ? em : null };
}

describe('Minha Jornada 365: indicadores vêm dos registros (RN-06.5)', () => {
  const registros = montarRegistros({
    progresso: [progresso(audio?.id ?? '', '2026-12-05T10:00:00.000Z', true), progresso(texto?.id ?? '', '2026-11-10T10:00:00.000Z', false), progresso('conteudo-removido', '2026-12-01T10:00:00.000Z', true)],
    praticas: [{ tipo: 'oracao_manha', conteudoId: texto?.id ?? '', data: '2026-12-06', realizadaEm: '2026-12-06T08:00:00.000Z' }],
    participacoes: travessia
      ? [{ jornadaId: travessia.id, iniciadaEm: '2026-12-02T10:00:00.000Z', atualizadoEm: '2026-12-03T10:00:00.000Z', ultimaEtapaId: null, etapasConcluidas: { [travessia.etapas[0]?.id ?? '']: '2026-12-03T10:00:00.000Z' }, concluidaEm: null }]
      : [],
    conteudos,
    jornadas,
  });

  it('cada indicador é a contagem do mesmo filtro usado no histórico', () => {
    const resumo = resumirJornada(registros, 'tudo', AGORA);
    for (const i of INDICADORES) expect(resumo.contagens[i.id]).toBe(registros.filter(i.filtro).length);
    expect(resumo.contagens.audios).toBe(1);
    expect(resumo.contagens.reflexoes).toBe(1);
    expect(resumo.contagens.praticas).toBe(1);
    expect(resumo.contagens['travessias-iniciadas']).toBe(travessia ? 1 : 0);
  });

  it('conteúdo que saiu do acervo não vira registro sem título', () => {
    expect(registros.some((r) => r.conteudoId === 'conteudo-removido')).toBe(false);
  });

  it('o período limita a contagem pela data civil de Recife', () => {
    const mes = resumirJornada(registros, 'mes', AGORA);
    expect(mes.contagens.reflexoes).toBe(0);
    expect(mes.contagens.audios).toBe(1);
    expect(mes.diasComAtividade).toBeGreaterThanOrEqual(3);
  });
});

describe('cálculos sem percentuais arbitrários', () => {
  it('fração só existe com base objetiva; sem base, é nula', () => {
    expect(fracaoDoConteudo(progresso('x', '2026-12-01T10:00:00.000Z', false), { paginas: null })).toBeCloseTo(0.2);
    expect(fracaoDoConteudo({ ...progresso('x', '2026-12-01T10:00:00.000Z', false), duracaoSegundos: 0, posicaoSegundos: 0, paginaAtual: 5 }, { paginas: 20 })).toBe(0.25);
    expect(fracaoDoConteudo({ ...progresso('x', '2026-12-01T10:00:00.000Z', false), duracaoSegundos: 0, posicaoSegundos: 0 }, { paginas: null })).toBeNull();
  });

  it('tempo de participação conta meses completos desde o ingresso', () => {
    expect(tempoDeParticipacao('2026-01-10T13:00:00.000Z', AGORA)).toBe('10 meses');
    expect(tempoDeParticipacao('2025-11-01T13:00:00.000Z', AGORA)).toBe('1 ano e 1 mês');
    expect(tempoDeParticipacao('2026-12-06T13:00:00.000Z', AGORA)).toBe('1 dia');
    expect(tempoDeParticipacao('2026-12-07T13:00:00.000Z', AGORA)).toBe('0 dias');
  });
});
