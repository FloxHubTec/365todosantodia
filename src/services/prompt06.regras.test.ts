import { describe, expect, it } from 'vitest';
import { buscarNoAcervo } from '@/adapters/mock/motorBusca';
import { visivelAoAssinante } from '@/adapters/mock/publicacao';
import { autores, categoriasConteudo, conteudos, jornadas } from '@/mocks/conteudos';
import { conteudo, etapa, jornada, PLANOS } from '@/mocks/fabrica';
import type { Jornada, ParticipacaoJornada } from '@/types';
import { diagnosticarConteudo } from './diagnostico';
import { acessoAJornada, acessoAoConteudo } from './elegibilidade';
import { concluirEtapaNaParticipacao, resumoJornada, situacaoDasEtapas, somarDias } from './jornadas';

const HOJE = '2026-12-06';
const ANUAL = { hoje: HOJE, planoId: PLANOS.anual };
const porId = (id: string) => jornadas.find((j) => j.id === id) as Jornada;
const estados = (j: Jornada, p?: ParticipacaoJornada, ctx = ANUAL) => situacaoDasEtapas(j, p, ctx).map((s) => s.estado);
const participacao = (jornadaId: string, iniciadaEm: string, concluidas: string[] = []): ParticipacaoJornada => ({
  jornadaId,
  iniciadaEm,
  atualizadoEm: iniciadaEm,
  ultimaEtapaId: concluidas.at(-1) ?? null,
  etapasConcluidas: Object.fromEntries(concluidas.map((id) => [id, iniciadaEm])),
  concluidaEm: null,
});

describe('liberação de etapas (PROMPT 06, seção 16)', () => {
  const cinco = (liberacao: Jornada['liberacao']) =>
    jornada({ id: 'j', tipo: 'serie', modulo: 'escola', slug: 'j', titulo: 'J', descricao: '', finalidade: '', liberacao, etapas: [1, 2, 3].map((n) => etapa({ id: `e${n}`, numero: n, titulo: `E${n}` })) });

  it('imediata: tudo aberto desde o início', () => {
    expect(estados(cinco({ modo: 'imediata', inicioColetivo: null }))).toEqual(['disponivel', 'disponivel', 'disponivel']);
  });

  it('sequencial: a próxima abre quando a anterior é concluída', () => {
    const j = cinco({ modo: 'sequencial', inicioColetivo: null });
    expect(estados(j)).toEqual(['disponivel', 'bloqueada', 'bloqueada']);
    expect(situacaoDasEtapas(j, undefined, ANUAL)[1]?.aguarda).toBe('anterior');
    expect(estados(j, participacao('j', '2026-12-01T10:00:00-03:00', ['e1']))).toEqual(['concluida', 'disponivel', 'bloqueada']);
  });

  it('diária: conta a partir do dia em que a pessoa começou, não do calendário', () => {
    const j = cinco({ modo: 'diaria', inicioColetivo: null });
    expect(estados(j)).toEqual(['disponivel', 'bloqueada', 'bloqueada']);
    const ontem = participacao('j', '2026-12-05T21:00:00-03:00');
    const s = situacaoDasEtapas(j, ontem, ANUAL);
    expect(s.map((x) => x.estado)).toEqual(['disponivel', 'disponivel', 'bloqueada']);
    expect(s[2]?.liberaEm).toBe('2026-12-07');
  });

  it('datas: cada etapa abre na data cadastrada (Caminho do Advento)', () => {
    const s = situacaoDasEtapas(porId('jor-travessia-advento'), undefined, ANUAL);
    expect(s.map((x) => x.estado)).toEqual(['disponivel', 'disponivel', 'bloqueada', 'bloqueada']);
    expect(s[2]?.liberaEm).toBe('2026-12-13');
  });

  it('calendário coletivo: todos começam juntos; antes da data nada abre', () => {
    const advento = porId('jor-retiro-advento');
    expect(advento.liberacao.inicioColetivo).toBe('2026-11-29');
    expect(estados(advento)).toEqual(advento.etapas.map((_, i) => (somarDias('2026-11-29', i) <= HOJE ? 'disponivel' : 'bloqueada')));
    expect(new Set(estados(porId('jor-retiro-quaresmal')))).toEqual(new Set(['bloqueada']));
  });

  it('somarDias atravessa meses e anos', () => {
    expect(somarDias('2026-12-30', 3)).toBe('2027-01-02');
    expect(somarDias('2027-02-27', 2)).toBe('2027-03-01');
  });

  it('progresso conta só as etapas do plano e conclui a coleção na última', () => {
    const familia = porId('jor-serie-familia');
    expect(estados(familia).at(-1)).toBe('fora_do_plano');
    let p = participacao(familia.id, '2026-12-01T10:00:00-03:00');
    for (const id of ['aula-familia-1', 'aula-familia-2', 'aula-familia-3']) p = concluirEtapaNaParticipacao(familia, p, id, PLANOS.anual, '2026-12-06T10:00:00-03:00');
    const r = resumoJornada(familia, p, ANUAL);
    expect([r.feitas, r.total, r.concluida]).toEqual([3, 3, true]);
    expect(p.concluidaEm).toBe('2026-12-06T10:00:00-03:00');
    // Com o plano trimestral, a aula 4 conta e a série ainda não terminou.
    const tri = resumoJornada(familia, { ...p, concluidaEm: null }, { hoje: HOJE, planoId: PLANOS.trimestral });
    expect([tri.feitas, tri.total, tri.concluida]).toEqual([3, 4, false]);
  });

  it('concluir de novo não muda a data original', () => {
    const j = porId('jor-travessia-perdao');
    const p1 = concluirEtapaNaParticipacao(j, participacao(j.id, '2026-12-01T10:00:00-03:00'), 'perdao-1', PLANOS.anual, '2026-12-02T10:00:00-03:00');
    const p2 = concluirEtapaNaParticipacao(j, p1, 'perdao-1', PLANOS.anual, '2026-12-05T10:00:00-03:00');
    expect(p2.etapasConcluidas['perdao-1']).toBe('2026-12-02T10:00:00-03:00');
  });
});

describe('elegibilidade (PROMPT 06, seção 26)', () => {
  const base = conteudo({ id: 'x', titulo: 'X', descricao: '', categoriaId: 'cat-exp-1' });
  it('plano, indisponibilidade e validade', () => {
    expect(acessoAoConteudo(base, ANUAL).situacao).toBe('liberado');
    expect(acessoAoConteudo({ ...base, planosAutorizados: [PLANOS.trimestral] }, ANUAL).situacao).toBe('outro_plano');
    expect(acessoAoConteudo({ ...base, indisponivel: true }, ANUAL).situacao).toBe('indisponivel');
    // Licença vencida: sai do ar para o assinante, sem apagar o histórico.
    expect(acessoAoConteudo({ ...base, validadeAte: '2026-12-01' }, ANUAL).situacao).toBe('indisponivel');
  });
  it('coleções com período: antes, durante e depois', () => {
    expect(acessoAJornada(porId('jor-retiro-quaresmal'), ANUAL)).toEqual({ situacao: 'antes_do_periodo', inicio: '2027-02-10' });
    expect(acessoAJornada(porId('jor-retiro-advento'), ANUAL).situacao).toBe('liberado');
    // A edição 2026 terminou, mas foi cadastrada para continuar aberta depois do período.
    expect(acessoAJornada(porId('jor-retiro-quaresmal-2026'), ANUAL).situacao).toBe('liberado');
    expect(acessoAJornada({ ...porId('jor-retiro-quaresmal-2026'), acessoAposPeriodo: false }, ANUAL).situacao).toBe('periodo_encerrado');
    expect(acessoAJornada(porId('jor-curso-rotina'), ANUAL).situacao).toBe('outro_plano');
  });
});

describe('estado editorial (RN-03.3)', () => {
  const agora = new Date('2026-12-06T09:00:00-03:00');
  it('só publicado, ou programado com data alcançada, aparece ao assinante', () => {
    expect(visivelAoAssinante({ statusEditorial: 'publicado', publicarEm: null }, agora)).toBe(true);
    expect(visivelAoAssinante({ statusEditorial: 'programado', publicarEm: '2026-12-20T09:00:00-03:00' }, agora)).toBe(false);
    expect(visivelAoAssinante({ statusEditorial: 'programado', publicarEm: '2026-12-06T08:00:00-03:00' }, agora)).toBe(true);
    for (const s of ['rascunho', 'incompleto', 'aguardando_publicacao', 'despublicado', 'arquivado'] as const) expect(visivelAoAssinante({ statusEditorial: s, publicarEm: null }, agora)).toBe(false);
  });
});

describe('busca local (PROMPT 06, seção 9)', () => {
  const acervo = { conteudos: conteudos.filter((c) => visivelAoAssinante(c, new Date('2026-12-06T09:00:00-03:00'))), jornadas: jornadas.filter((j) => visivelAoAssinante(j, new Date('2026-12-06T09:00:00-03:00'))), categorias: categoriasConteudo, autores };
  const buscar = (termo: string, extra: object = {}) => buscarNoAcervo(acervo, { termo, ...extra });

  it('ignora acentos e maiúsculas', () => {
    const comAcento = buscar('perdão').map((r) => r.id);
    expect(buscar('PERDAO').map((r) => r.id)).toEqual(comAcento);
    expect(comAcento).toContain('cont-perdao');
    expect(comAcento).toContain('jor-travessia-perdao');
  });

  it('encontra por série, tema, palavra-chave e autor; traz aulas das séries', () => {
    expect(buscar('conversar melhor').some((r) => r.id === 'jor-serie-familia')).toBe(true);
    expect(buscar('falar com cuidado').find((r) => r.tipo === 'aula')?.etapaId).toBe('aula-familia-3');
    expect(buscar('gratidão').some((r) => r.tipo === 'jornada')).toBe(true);
  });

  it('não mostra rascunho, programado futuro nem item só de coleção', () => {
    const ids = buscar('natal').concat(buscar('rascunho')).map((r) => r.id);
    expect(ids).not.toContain('cont-programado-natal');
    expect(ids).not.toContain('jor-serie-natal');
    expect(ids).not.toContain('cont-rascunho');
    expect(buscar('falar com cuidado').some((r) => r.id === 'cont-aula-falar')).toBe(false);
  });

  it('filtra por tipo e ordena', () => {
    expect(new Set(buscar('família', { tipos: ['aula'] }).map((r) => r.tipo))).toEqual(new Set(['aula']));
    const alfa = buscar('família', { ordem: 'alfabetica' }).map((r) => r.titulo);
    expect(alfa).toEqual([...alfa].sort((a, b) => a.localeCompare(b, 'pt-BR')));
    expect(buscar('   ')).toEqual([]);
    expect(buscar('xyzabc')).toEqual([]);
  });
});

describe('diagnóstico técnico (PROMPT 06, seção 32)', () => {
  const ctx = { planoId: PLANOS.anual, hoje: HOJE, baixado: false, temProgresso: false, online: true };
  it('explica por que não abre, sem dados pessoais', () => {
    const video = conteudos.find((c) => c.id === 'cont-aula-ouvir') ?? null;
    const r = diagnosticarConteudo(video, ctx);
    expect(r.every((v) => v.ok)).toBe(true);
    expect(r.find((v) => v.item === 'legenda')?.detalhe).toContain('pt-BR');
    expect(diagnosticarConteudo(null, ctx)[0]?.ok).toBe(false);
    const semLegenda = diagnosticarConteudo(video && { ...video, legendas: [] }, ctx);
    expect(semLegenda.find((v) => v.item === 'legenda')?.ok).toBe(false);
    const offline = diagnosticarConteudo(video, { ...ctx, online: false });
    expect(offline.find((v) => v.item === 'download')?.ok).toBe(false);
    expect(JSON.stringify(r)).not.toMatch(/Maria|anota|diário|humor/i);
  });
});
