/**
 * Aritmética de datas civis (AAAA-MM-DD, fuso de Recife já aplicado). Usa UTC só para contar
 * dias, sem risco de horário de verão ou de cair no dia vizinho. Compartilhada pelo
 * calendário do Diário, pelo Planner e pelas jornadas.
 */
import type { DataCivil } from '@/types';
import { deDataCivil } from './formatacao';

const partes = (data: DataCivil) => {
  const [a, m, d] = data.split('-').map(Number);
  return { a: a ?? 1970, m: m ?? 1, d: d ?? 1 };
};
const civilUtc = (a: number, m: number, d: number): DataCivil => new Date(Date.UTC(a, m - 1, d)).toISOString().slice(0, 10);

export function somarDias(data: DataCivil, dias: number): DataCivil {
  const { a, m, d } = partes(data);
  return civilUtc(a, m, d + dias);
}

/** 0 = domingo. */
export function diaDaSemana(data: DataCivil): number {
  const { a, m, d } = partes(data);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}

/** Semana de domingo a sábado, como nos calendários brasileiros. */
export function diasDaSemana(data: DataCivil): DataCivil[] {
  const inicio = somarDias(data, -diaDaSemana(data));
  return Array.from({ length: 7 }, (_, i) => somarDias(inicio, i));
}

export interface MesCivil {
  ano: number;
  /** 1 a 12 */
  mes: number;
}

export const mesDe = (data: DataCivil): MesCivil => {
  const { a, m } = partes(data);
  return { ano: a, mes: m };
};

export function somarMeses({ ano, mes }: MesCivil, n: number): MesCivil {
  const total = ano * 12 + (mes - 1) + n;
  return { ano: Math.floor(total / 12), mes: (total % 12) + 1 };
}

export const primeiroDia = ({ ano, mes }: MesCivil): DataCivil => civilUtc(ano, mes, 1);

export function diasDoMes({ ano, mes }: MesCivil): DataCivil[] {
  const total = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return Array.from({ length: total }, (_, i) => civilUtc(ano, mes, i + 1));
}

/** Semanas do mês para a grade do calendário; `null` preenche antes e depois. */
export function gradeDoMes(m: MesCivil): Array<Array<DataCivil | null>> {
  const dias = diasDoMes(m);
  const celulas: Array<DataCivil | null> = [...Array<null>(diaDaSemana(dias[0] ?? primeiroDia(m))).fill(null), ...dias];
  while (celulas.length % 7) celulas.push(null);
  return Array.from({ length: celulas.length / 7 }, (_, i) => celulas.slice(i * 7, i * 7 + 7));
}

export const mesmoMes = (data: DataCivil, m: MesCivil) => data.startsWith(`${m.ano}-${String(m.mes).padStart(2, '0')}-`);

const NOMES_MES = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'America/Recife' });
/** "dezembro de 2026" */
export const nomeDoMes = (m: MesCivil) => NOMES_MES.format(deDataCivil(primeiroDia(m)));

const DIA_SEMANA_CURTO = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'America/Recife' });
const DIA_SEMANA_LONGO = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'America/Recife' });
/** "dom." */
export const diaSemanaCurto = (data: DataCivil) => DIA_SEMANA_CURTO.format(deDataCivil(data));
/** "domingo" */
export const diaSemanaLongo = (data: DataCivil) => DIA_SEMANA_LONGO.format(deDataCivil(data));
