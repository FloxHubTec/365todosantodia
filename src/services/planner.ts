/**
 * Meu Planner (PROMPT 07). Regras puras de tarefas, metas e hábitos, calculadas sempre dos
 * registros da própria pessoa. Sem pontuação, ranking, penalidade ou mensagem de fracasso:
 * o que não foi feito simplesmente continua disponível (seção 3).
 */
import { repositorios } from '@/adapters';
import type { DataCivil, DataISO, Habito, Id, Lembrete, Meta, Tarefa } from '@/types';
import { diaDaSemana, diasDaSemana, mesmoMes, type MesCivil } from '@/utils/datas';
import { dataCivil } from '@/utils/formatacao';

const diaDe = (iso: DataISO) => dataCivil(new Date(iso));

export const planner = repositorios.planner;
export const listarModelos = () => repositorios.planner.listarModelos();
export const listarCategoriasMeta = () => repositorios.planner.listarCategoriasMeta();

/* ---------- Tarefas ---------- */

export interface OcorrenciaTarefa {
  tarefa: Tarefa;
  data: DataCivil;
  concluida: boolean;
}

const aberta = (t: Tarefa) => t.status === 'pendente' || t.status === 'reprogramada';

/** A tarefa aparece neste dia? Recorrentes aparecem a partir da data de início. */
export function ocorreEm(t: Tarefa, data: DataCivil): boolean {
  if (!t.data || t.status === 'cancelada') return false;
  if (t.recorrencia === 'nenhuma') return t.data === data;
  if (data < t.data) return false;
  if (t.recorrencia === 'diaria') return true;
  if (t.recorrencia === 'semanal') return diaDaSemana(t.data) === diaDaSemana(data);
  return t.data.slice(8) === data.slice(8);
}

export const concluidaEm = (t: Tarefa, data: DataCivil) => (t.recorrencia === 'nenhuma' ? t.status === 'concluida' : Boolean(t.ocorrenciasConcluidas[data]));

/** Tarefas e compromissos do dia: prioridades primeiro, depois a ordem escolhida e o horário. */
export function tarefasDoDia(tarefas: Tarefa[], data: DataCivil): OcorrenciaTarefa[] {
  return tarefas
    .filter((t) => ocorreEm(t, data))
    .map((tarefa) => ({ tarefa, data, concluida: concluidaEm(tarefa, data) }))
    .sort((a, b) => Number(b.tarefa.prioridade) - Number(a.tarefa.prioridade) || a.tarefa.ordem - b.tarefa.ordem || (a.tarefa.horario ?? '99').localeCompare(b.tarefa.horario ?? '99'));
}

/** Marcar ou desmarcar como realizada. Nunca automático: sempre por ação da pessoa. */
export function alternarConclusao(t: Tarefa, data: DataCivil, agora: DataISO = new Date().toISOString()): Tarefa {
  if (t.recorrencia !== 'nenhuma') {
    const ocorrencias = t.ocorrenciasConcluidas[data]
      ? Object.fromEntries(Object.entries(t.ocorrenciasConcluidas).filter(([d]) => d !== data))
      : { ...t.ocorrenciasConcluidas, [data]: agora };
    return { ...t, ocorrenciasConcluidas: ocorrencias, atualizadaEm: agora };
  }
  const concluir = t.status !== 'concluida';
  return { ...t, status: concluir ? 'concluida' : t.dataOriginal ? 'reprogramada' : 'pendente', concluidaEm: concluir ? agora : null, atualizadaEm: agora };
}

/** Levar para outro dia, guardando a data original. */
export function reprogramar(t: Tarefa, novaData: DataCivil, agora: DataISO = new Date().toISOString()): Tarefa {
  if (t.data === novaData) return t;
  return { ...t, data: novaData, status: 'reprogramada', dataOriginal: t.dataOriginal ?? t.data, concluidaEm: null, atualizadaEm: agora };
}

/** Sobe ou desce uma tarefa entre as do dia (alternativa ao arrastar). Retorna as alteradas. */
export function moverTarefa(doDia: Tarefa[], id: Id, direcao: -1 | 1, agora: DataISO = new Date().toISOString()): Tarefa[] {
  const lista = [...doDia];
  const i = lista.findIndex((t) => t.id === id);
  const j = i + direcao;
  if (i < 0 || j < 0 || j >= lista.length) return [];
  [lista[i], lista[j]] = [lista[j] as Tarefa, lista[i] as Tarefa];
  return lista.flatMap((t, ordem) => (t.ordem === ordem + 1 ? [] : [{ ...t, ordem: ordem + 1, atualizadaEm: agora }]));
}

export const tarefasPendentes = (tarefas: Tarefa[]) => tarefas.filter(aberta);

/* ---------- Metas ---------- */

/** Progresso real: etapas concluídas ou o valor informado pela pessoa. Sem etapas, sem número. */
export function progressoMeta(m: Meta): number | null {
  if (m.status === 'concluida') return 100;
  if (m.acompanhamento === 'manual') return Math.min(100, Math.max(0, Math.round(m.progressoManual)));
  if (m.etapas.length === 0) return null;
  return Math.round((m.etapas.filter((e) => e.concluidaEm).length / m.etapas.length) * 100);
}

/* ---------- Hábitos ---------- */

const pausadoEm = (h: Habito, data: DataCivil) => h.pausas.some((p) => data >= p.de && (p.ate === null || data < p.ate));

/** O hábito está previsto para este dia? Semanal: qualquer dia, até completar as vezes da semana. */
export function habitoPrevisto(h: Habito, data: DataCivil): boolean {
  if (data < h.inicio || pausadoEm(h, data)) return false;
  if (h.frequencia === 'diaria' || h.frequencia === 'semanal') return true;
  return h.diasSemana.includes(diaDaSemana(data));
}

export const registradoEm = (h: Habito, data: DataCivil) => h.registros.includes(data);

/** Registrar ou corrigir (desmarcar) um dia. */
export function alternarRegistro(h: Habito, data: DataCivil, agora: DataISO = new Date().toISOString()): Habito {
  const registros = registradoEm(h, data) ? h.registros.filter((d) => d !== data) : [...h.registros, data].sort();
  return { ...h, registros, atualizadoEm: agora };
}

export function pausarHabito(h: Habito, hoje: DataCivil, agora: DataISO = new Date().toISOString()): Habito {
  return h.status === 'pausado' ? h : { ...h, status: 'pausado', pausas: [...h.pausas, { de: hoje, ate: null }], atualizadoEm: agora };
}

export function retomarHabito(h: Habito, hoje: DataCivil, agora: DataISO = new Date().toISOString()): Habito {
  return h.status === 'ativo' ? h : { ...h, status: 'ativo', pausas: h.pausas.map((p) => (p.ate === null ? { ...p, ate: hoje } : p)), atualizadoEm: agora };
}

/** Frase descritiva, sem cobrança: "Você registrou este hábito em 12 dias neste mês." */
export function resumoHabitoNoMes(h: Habito, mes: MesCivil) {
  const dias = h.registros.filter((d) => mesmoMes(d, mes)).length;
  return { dias, frase: dias === 0 ? 'Nenhum registro neste mês ainda.' : `Você registrou este hábito em ${dias} ${dias === 1 ? 'dia' : 'dias'} neste mês.` };
}

/** Para hábitos semanais: quantas vezes nesta semana. */
export const vezesNaSemana = (h: Habito, data: DataCivil) => diasDaSemana(data).filter((d) => h.registros.includes(d)).length;

/* ---------- Lembretes ---------- */

/** O lembrete toca neste dia? */
export function lembreteNoDia(l: Lembrete, data: DataCivil): boolean {
  if (!l.ativo) return false;
  if (l.recorrencia === 'nenhuma') return l.data === data;
  if (data < l.data) return false;
  return l.recorrencia === 'diaria' || diaDaSemana(l.data) === diaDaSemana(data);
}

/* ---------- Histórico ---------- */

export interface AtividadeRealizada {
  quando: DataISO;
  data: DataCivil;
  tipo: 'tarefa' | 'habito' | 'meta' | 'etapa_meta';
  titulo: string;
}

/** Histórico calculado dos próprios registros, sem uma segunda base (seção 15). */
export function historicoAtividades({ tarefas, habitos, metas }: { tarefas: Tarefa[]; habitos: Habito[]; metas: Meta[] }): AtividadeRealizada[] {
  const lista: AtividadeRealizada[] = [];
  for (const t of tarefas) {
    if (t.recorrencia === 'nenhuma' && t.status === 'concluida' && t.concluidaEm) lista.push({ quando: t.concluidaEm, data: t.data ?? diaDe(t.concluidaEm), tipo: 'tarefa', titulo: t.titulo });
    for (const [data, quando] of Object.entries(t.ocorrenciasConcluidas)) lista.push({ quando, data, tipo: 'tarefa', titulo: t.titulo });
  }
  for (const h of habitos) for (const data of h.registros) lista.push({ quando: `${data}T23:59:00-03:00`, data, tipo: 'habito', titulo: h.titulo });
  for (const m of metas) {
    if (m.concluidaEm) lista.push({ quando: m.concluidaEm, data: diaDe(m.concluidaEm), tipo: 'meta', titulo: m.titulo });
    for (const e of m.etapas) if (e.concluidaEm) lista.push({ quando: e.concluidaEm, data: diaDe(e.concluidaEm), tipo: 'etapa_meta', titulo: `${e.titulo} (${m.titulo})` });
  }
  return lista.sort((a, b) => b.data.localeCompare(a.data) || b.quando.localeCompare(a.quando));
}
