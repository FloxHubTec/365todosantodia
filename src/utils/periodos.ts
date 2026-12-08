/**
 * Períodos dos filtros administrativos (PROMPT 09, seção 9), sempre em data civil de Recife.
 * Indicadores de evento usam o período; indicadores de posição usam a data de referência.
 */
import type { DataCivil, DataISO } from '@/types';
import { somarDias } from './datas';
import { dataCivil, deDataCivil, formatarData } from './formatacao';

export type ChavePeriodo = 'hoje' | '7d' | '30d' | 'mes' | 'mes_anterior' | 'trimestre' | 'ano' | 'personalizado';

export const OPCOES_PERIODO: Array<{ valor: ChavePeriodo; texto: string }> = [
  { valor: 'hoje', texto: 'Hoje' },
  { valor: '7d', texto: 'Últimos 7 dias' },
  { valor: '30d', texto: 'Últimos 30 dias' },
  { valor: 'mes', texto: 'Este mês' },
  { valor: 'mes_anterior', texto: 'Mês anterior' },
  { valor: 'trimestre', texto: 'Este trimestre' },
  { valor: 'ano', texto: 'Este ano' },
  { valor: 'personalizado', texto: 'Período personalizado' },
];

export interface PeriodoCivil {
  chave: ChavePeriodo;
  de: DataCivil;
  ate: DataCivil;
}

const ehData = (v: string | null | undefined): v is DataCivil => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
const ehChave = (v: string | null | undefined): v is ChavePeriodo => OPCOES_PERIODO.some((o) => o.valor === v);
const ultimoDiaDoMes = (ano: number, mes: number): DataCivil => new Date(Date.UTC(ano, mes, 0)).toISOString().slice(0, 10);
const doisDigitos = (n: number) => String(n).padStart(2, '0');

/** Converte a escolha em datas de início e fim, inclusivas. Período invertido é corrigido. */
export function resolverPeriodo(chave: ChavePeriodo, agora: Date = new Date(), personalizado?: { de?: string | null; ate?: string | null }): PeriodoCivil {
  const hoje = dataCivil(agora);
  const [ano = 1970, mes = 1] = hoje.split('-').map(Number);
  switch (chave) {
    case 'hoje':
      return { chave, de: hoje, ate: hoje };
    case '7d':
      return { chave, de: somarDias(hoje, -6), ate: hoje };
    case '30d':
      return { chave, de: somarDias(hoje, -29), ate: hoje };
    case 'mes':
      return { chave, de: `${ano}-${doisDigitos(mes)}-01`, ate: hoje };
    case 'mes_anterior': {
      const a = mes === 1 ? ano - 1 : ano;
      const m = mes === 1 ? 12 : mes - 1;
      return { chave, de: `${a}-${doisDigitos(m)}-01`, ate: ultimoDiaDoMes(a, m) };
    }
    case 'trimestre': {
      const inicio = Math.floor((mes - 1) / 3) * 3 + 1;
      return { chave, de: `${ano}-${doisDigitos(inicio)}-01`, ate: hoje };
    }
    case 'ano':
      return { chave, de: `${ano}-01-01`, ate: hoje };
    case 'personalizado': {
      const de = ehData(personalizado?.de) ? personalizado.de : somarDias(hoje, -29);
      const ate = ehData(personalizado?.ate) ? personalizado.ate : hoje;
      return de <= ate ? { chave, de, ate } : { chave, de: ate, ate: de };
    }
  }
}

/** Lê o período da URL. Sem escolha válida, o padrão da tela ("Últimos 30 dias" no painel). */
export function periodoDaBusca(p: URLSearchParams, agora: Date = new Date(), padrao: ChavePeriodo = '30d'): PeriodoCivil {
  const chave = p.get('periodo');
  return resolverPeriodo(ehChave(chave) ? chave : padrao, agora, { de: p.get('de'), ate: p.get('ate') });
}

export function periodoNaBusca(periodo: PeriodoCivil, p: URLSearchParams = new URLSearchParams()): URLSearchParams {
  p.set('periodo', periodo.chave);
  if (periodo.chave === 'personalizado') {
    p.set('de', periodo.de);
    p.set('ate', periodo.ate);
  } else {
    p.delete('de');
    p.delete('ate');
  }
  return p;
}

export const formatarDataCivil = (d: DataCivil) => formatarData(deDataCivil(d));

/** "Últimos 30 dias, de 08/11/2026 a 07/12/2026". Sempre mostra as datas (seção 9). */
export function descreverPeriodo(p: PeriodoCivil): string {
  const nome = OPCOES_PERIODO.find((o) => o.valor === p.chave)?.texto ?? 'Período';
  return p.de === p.ate ? `${nome}, ${formatarDataCivil(p.de)}` : `${nome}, de ${formatarDataCivil(p.de)} a ${formatarDataCivil(p.ate)}`;
}

export const noPeriodo = (iso: DataISO | null | undefined, p: { de: DataCivil; ate: DataCivil }) => {
  if (!iso) return false;
  const d = dataCivil(new Date(iso));
  return d >= p.de && d <= p.ate;
};

/** Meses civis que terminam no mês de referência, do mais antigo ao mais recente. */
export function ultimosMeses(quantidade: number, agora: Date = new Date()): Array<{ de: DataCivil; ate: DataCivil; chave: string }> {
  const [ano = 1970, mes = 1] = dataCivil(agora).split('-').map(Number);
  return Array.from({ length: quantidade }, (_, k) => {
    const total = ano * 12 + (mes - 1) - (quantidade - 1 - k);
    const a = Math.floor(total / 12);
    const m = (total % 12) + 1;
    return { de: `${a}-${doisDigitos(m)}-01`, ate: ultimoDiaDoMes(a, m), chave: `${a}-${doisDigitos(m)}` };
  });
}
