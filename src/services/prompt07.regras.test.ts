import { describe, expect, it } from 'vitest';
import { escolherPergunta } from '@/adapters/mock/motorPerguntas';
import { perguntasDiario, programacaoPerguntas, sementeDemonstracao } from '@/mocks/pessoal';
import type { AtribuicaoPergunta, Habito, Lembrete, Meta, RegistroDiario, Tarefa } from '@/types';
import { diasDaSemana, gradeDoMes, nomeDoMes, somarMeses } from '@/utils/datas';
import { filtrarRegistros, resumoEmocional } from './diario';
import { gerarCsv, gerarTexto, montarLinhas } from './exportacao';
import {
  alternarConclusao,
  alternarRegistro,
  habitoPrevisto,
  historicoAtividades,
  lembreteNoDia,
  moverTarefa,
  ocorreEm,
  pausarHabito,
  progressoMeta,
  reprogramar,
  resumoHabitoNoMes,
  retomarHabito,
  tarefasDoDia,
} from './planner';

const publicadas = perguntasDiario.filter((p) => p.statusEditorial === 'publicado');
const atrib = (perguntaId: string, data: string): AtribuicaoPergunta => ({ perguntaId, data, texto: '', regra: 'atemporal', atribuidaEm: `${data}T07:00:00-03:00` });
const escolher = (data: string, extra: Partial<Parameters<typeof escolherPergunta>[0]> = {}) => escolherPergunta({ perguntas: publicadas, programacao: programacaoPerguntas, data, jornadasAtivas: [], anteriores: [], ...extra });

describe('pergunta do dia (seção 7)', () => {
  it('prioridade: data específica, calendário, jornada, tema, atemporal', () => {
    expect(escolher('2026-12-25')?.pergunta.id).toBe('perg-natal');
    expect(escolher('2026-12-13')?.regra).toBe('calendario');
    expect(escolher('2026-12-06', { jornadasAtivas: ['jor-travessia-gratidao'] })?.pergunta.id).toBe('perg-gratidao-travessia');
    expect(escolher('2026-12-06')?.pergunta.id).toBe('perg-advento');
    expect(escolher('2027-02-01')?.pergunta.id).toBe('perg-1');
  });

  it('tema e jornada não se repetem; atemporal volta à mais antiga depois de usar todas', () => {
    expect(escolher('2026-12-07', { anteriores: [atrib('perg-advento', '2026-12-06')] })?.regra).toBe('atemporal');
    const todas = ['perg-1', 'perg-2', 'perg-3', 'perg-4', 'perg-5'].map((id, i) => atrib(id, `2026-11-0${i + 1}`));
    expect(escolher('2027-03-01', { anteriores: todas })?.pergunta.id).toBe('perg-1');
  });

  it('é determinística e ignora rascunho e programada', () => {
    expect(escolher('2026-12-06')).toEqual(escolher('2026-12-06'));
    expect(publicadas.map((p) => p.id)).not.toContain('perg-rascunho');
    expect(publicadas.map((p) => p.id)).not.toContain('perg-programada');
  });
});

const tarefa = (t: Partial<Tarefa>): Tarefa => ({ ...(sementeDemonstracao.tarefas[0] as Tarefa), prioridade: false, ...t });

describe('tarefas (seções 16 a 20)', () => {
  it('recorrência diária, semanal e mensal a partir do início', () => {
    const diaria = tarefa({ data: '2026-12-01', recorrencia: 'diaria' });
    expect([ocorreEm(diaria, '2026-11-30'), ocorreEm(diaria, '2026-12-09')]).toEqual([false, true]);
    expect(ocorreEm(tarefa({ data: '2026-12-01', recorrencia: 'semanal' }), '2026-12-08')).toBe(true);
    expect(ocorreEm(tarefa({ data: '2026-12-01', recorrencia: 'mensal' }), '2027-01-01')).toBe(true);
    expect(ocorreEm(tarefa({ status: 'cancelada' }), '2026-12-06')).toBe(false);
  });

  it('concluir e desmarcar, inclusive ocorrência de recorrente; nunca automático', () => {
    const t = tarefa({});
    const feita = alternarConclusao(t, '2026-12-06', 'X');
    expect([feita.status, feita.concluidaEm]).toEqual(['concluida', 'X']);
    expect(alternarConclusao(feita, '2026-12-06').status).toBe('pendente');
    const rec = alternarConclusao(tarefa({ recorrencia: 'diaria', data: '2026-12-01' }), '2026-12-06', 'Y');
    expect(rec.ocorrenciasConcluidas['2026-12-06']).toBe('Y');
    expect(alternarConclusao(rec, '2026-12-06').ocorrenciasConcluidas).not.toHaveProperty('2026-12-06');
    expect(tarefasDoDia([tarefa({})], '2026-12-06')[0]?.concluida).toBe(false);
  });

  it('reprogramar guarda a data original; desmarcar volta a reprogramada', () => {
    const r = reprogramar(tarefa({ data: '2026-12-03' }), '2026-12-07');
    expect([r.data, r.dataOriginal, r.status]).toEqual(['2026-12-07', '2026-12-03', 'reprogramada']);
    expect(alternarConclusao(alternarConclusao(r, '2026-12-07'), '2026-12-07').status).toBe('reprogramada');
  });

  it('prioridades primeiro e reorganização por Subir e Descer', () => {
    const a = tarefa({ id: 'a', ordem: 1 });
    const b = tarefa({ id: 'b', ordem: 2, prioridade: true });
    const c = tarefa({ id: 'c', ordem: 3 });
    expect(tarefasDoDia([a, b, c], '2026-12-06').map((o) => o.tarefa.id)).toEqual(['b', 'a', 'c']);
    const mudadas = moverTarefa([a, c], 'c', -1);
    expect(mudadas.map((t) => [t.id, t.ordem])).toEqual([
      ['c', 1],
      ['a', 2],
    ]);
    expect(moverTarefa([a, c], 'a', -1)).toEqual([]);
  });
});

describe('metas e hábitos (seções 21 a 24)', () => {
  const meta = sementeDemonstracao.metas[0] as Meta;
  it('progresso real: etapas ou valor informado; sem etapas, sem número', () => {
    expect(progressoMeta(meta)).toBe(33);
    expect(progressoMeta({ ...meta, etapas: [] })).toBeNull();
    expect(progressoMeta({ ...meta, acompanhamento: 'manual', progressoManual: 140 })).toBe(100);
    expect(progressoMeta({ ...meta, status: 'concluida' })).toBe(100);
  });

  const habito = sementeDemonstracao.habitos[1] as Habito; // seg, qua, sex
  it('previsto conforme frequência; pausa interrompe e retomada volta, sem penalidade', () => {
    expect([habitoPrevisto(habito, '2026-12-07'), habitoPrevisto(habito, '2026-12-06')]).toEqual([true, false]);
    const pausado = pausarHabito(habito, '2026-12-07');
    expect(habitoPrevisto(pausado, '2026-12-09')).toBe(false);
    const retomado = retomarHabito(pausado, '2026-12-14');
    expect([retomado.status, habitoPrevisto(retomado, '2026-12-14'), habitoPrevisto(retomado, '2026-12-09')]).toEqual(['ativo', true, false]);
    expect(retomado.registros).toEqual(habito.registros);
  });

  it('registrar, corrigir e frase descritiva do mês', () => {
    const h = alternarRegistro(habito, '2026-12-07');
    expect(h.registros).toContain('2026-12-07');
    expect(alternarRegistro(h, '2026-12-07').registros).not.toContain('2026-12-07');
    expect(resumoHabitoNoMes(sementeDemonstracao.habitos[0] as Habito, { ano: 2026, mes: 12 }).frase).toBe('Você registrou este hábito em 4 dias neste mês.');
    expect(resumoHabitoNoMes(habito, { ano: 2027, mes: 1 }).frase).toBe('Nenhum registro neste mês ainda.');
  });

  it('lembretes: diário, semanal, único e desativado', () => {
    const [diario, unico, desativado] = sementeDemonstracao.lembretes as [Lembrete, Lembrete, Lembrete];
    expect(lembreteNoDia(diario, '2026-12-20')).toBe(true);
    expect([lembreteNoDia(unico, '2026-12-08'), lembreteNoDia(unico, '2026-12-09')]).toEqual([true, false]);
    expect(lembreteNoDia(desativado, '2026-12-06')).toBe(false);
    expect(lembreteNoDia({ ...diario, recorrencia: 'semanal' }, '2026-12-08')).toBe(true);
  });

  it('histórico vem dos próprios registros, do mais recente para o mais antigo', () => {
    const h = historicoAtividades(sementeDemonstracao);
    expect(h.length).toBeGreaterThan(5);
    expect(h[0]?.data).toBe('2026-12-05');
    expect(h.some((a) => a.tipo === 'etapa_meta' && a.titulo.startsWith('Escolher o livro'))).toBe(true);
  });
});

describe('diário: busca, resumo emocional e exportação', () => {
  const registros = sementeDemonstracao.registros as RegistroDiario[];
  it('busca local sem acento, por tipo e data', () => {
    expect(filtrarRegistros(registros, { termo: 'irma' }).map((r) => r.id)).toEqual(['reg-demo-2']);
    expect(filtrarRegistros(registros, { termo: 'TRANQUILIDADE' }).map((r) => r.id)).toEqual(['reg-demo-1']);
    expect(filtrarRegistros(registros, { tipo: 'gratidao' })).toHaveLength(2);
    expect(filtrarRegistros(registros, { data: '2026-12-05' })).toHaveLength(2);
  });

  it('resumo emocional só descreve: dias e contagem por sentimento', () => {
    const r = resumoEmocional(sementeDemonstracao.humores, '2026-12-01', '2026-12-31');
    expect(r).toEqual({ diasRegistrados: 5, porHumor: { muito_triste: 0, triste: 1, regular: 1, bem: 2, muito_bem: 1 } });
    expect(Object.keys(r)).not.toContain('indice');
  });

  it('exporta só o escolhido e o período, em texto e CSV íntegros', () => {
    const dados = { registros, humores: sementeDemonstracao.humores, tarefas: [], metas: [], habitos: [] };
    const linhas = montarLinhas(dados, ['gratidao'], '2026-12-01', '');
    expect(linhas.map((l) => l.texto)).toEqual(['Pela conversa boa com a vizinha no portão.']);
    expect(montarLinhas(dados, ['humor'], '', '')).toHaveLength(7);
    const csv = gerarCsv(montarLinhas(dados, ['livre'], '', ''));
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"Planos para o domingo"');
    expect(csv.split('\r\n').filter(Boolean)).toHaveLength(3);
    expect(gerarCsv([{ tipo: 'X', data: '', titulo: 'Com "aspas"', texto: 'a;b', detalhe: '' }])).toContain('"Com ""aspas"""');
    const txt = gerarTexto(linhas, new Date('2026-12-06T09:00:00-03:00'));
    expect(txt).toContain('Este arquivo contém informações pessoais');
    expect(txt).toContain('04/12/2026');
  });
});

describe('datas do calendário', () => {
  it('grade de dezembro de 2026 começa na terça e semanas de domingo a sábado', () => {
    const grade = gradeDoMes({ ano: 2026, mes: 12 });
    expect(grade[0]?.slice(0, 3)).toEqual([null, null, '2026-12-01']);
    expect(grade.flat().filter(Boolean)).toHaveLength(31);
    expect(diasDaSemana('2026-12-09')).toEqual(['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12']);
    expect(somarMeses({ ano: 2026, mes: 12 }, 1)).toEqual({ ano: 2027, mes: 1 });
    expect(nomeDoMes({ ano: 2026, mes: 12 })).toBe('dezembro de 2026');
  });
});
