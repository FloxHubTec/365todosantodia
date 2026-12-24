/** Formatação brasileira centralizada (DESIGN_SYSTEM 14.4). Fuso America/Recife. */
import { FUSO_HORARIO, LOCALIDADE, MOEDA } from '@/config/ambiente';
import type { Centavos, DataCivil, DataISO } from '@/types';

const moeda = new Intl.NumberFormat(LOCALIDADE, { style: 'currency', currency: MOEDA });
const numero = new Intl.NumberFormat(LOCALIDADE);
const percentual = new Intl.NumberFormat(LOCALIDADE, { style: 'percent', maximumFractionDigits: 1 });
const data = new Intl.DateTimeFormat(LOCALIDADE, { timeZone: FUSO_HORARIO, day: '2-digit', month: '2-digit', year: 'numeric' });
const hora = new Intl.DateTimeFormat(LOCALIDADE, { timeZone: FUSO_HORARIO, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const dataExtenso = new Intl.DateTimeFormat(LOCALIDADE, { timeZone: FUSO_HORARIO, weekday: 'long', day: 'numeric', month: 'long' });
const diaMes = new Intl.DateTimeFormat(LOCALIDADE, { timeZone: FUSO_HORARIO, day: 'numeric', month: 'long' });
const mesAno = new Intl.DateTimeFormat(LOCALIDADE, { timeZone: FUSO_HORARIO, month: 'long', year: 'numeric' });
const horaNumerica = new Intl.DateTimeFormat(LOCALIDADE, { timeZone: FUSO_HORARIO, hour: 'numeric', hourCycle: 'h23' });
const civil = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO_HORARIO, year: 'numeric', month: '2-digit', day: '2-digit' });

/** Troca o espaço especial do Intl por espaço comum, para leitura e comparação previsíveis. */
const normalizarEspacos = (texto: string) => texto.replace(/[\u00a0\u202f]/g, ' ');

export function formatarMoeda(centavos: Centavos): string {
  if (!Number.isInteger(centavos)) throw new Error('Valores monetários devem estar em centavos inteiros.');
  const texto = normalizarEspacos(moeda.format(Math.abs(centavos) / 100));
  return centavos < 0 ? `−${texto}` : texto;
}

export const formatarNumero = (valor: number) => numero.format(valor);
export const formatarPercentual = (fracao: number) => normalizarEspacos(percentual.format(fracao));
/** Data válida ou null. Uma data ausente ou corrompida não deve derrubar a tela. */
const comoData = (iso: DataISO | Date): Date | null => {
  // Data sem hora é dia civil: meio-dia em Recife evita mostrar o dia anterior.
  const valor = new Date(typeof iso === 'string' && iso.length === 10 ? `${iso}T12:00:00-03:00` : iso);
  return Number.isNaN(valor.getTime()) ? null : valor;
};
export const formatarData = (iso: DataISO | Date) => {
  const valor = comoData(iso);
  return valor ? data.format(valor) : '';
};
export const formatarHora = (iso: DataISO | Date) => {
  const valor = comoData(iso);
  return valor ? hora.format(valor) : '';
};
export const formatarDataHora = (iso: DataISO | Date) => {
  const valor = comoData(iso);
  return valor ? `${data.format(valor)} ${hora.format(valor)}` : '';
};

/** Data civil AAAA-MM-DD em Recife. O "dia" do assinante segue este fuso (RN-04). */
export const dataCivil = (agora: Date = new Date()): DataCivil => civil.format(agora);

/** Meio-dia de Recife na data civil, para formatar sem risco de cair no dia vizinho. */
export const deDataCivil = (data: DataCivil) => new Date(`${data}T12:00:00-03:00`);

/** "sábado, 5 de dezembro" */
/** "13 de dezembro": datas próximas, sem o ano. Recebe data civil. */
export const formatarDiaMes = (data: DataCivil) => diaMes.format(deDataCivil(data));

export const formatarDataExtenso = (iso: DataISO | Date) => dataExtenso.format(new Date(iso));

/** "dezembro de 2026" */
export const formatarMesAno = (iso: DataISO | Date) => mesAno.format(new Date(iso));

/** Duração curta para cards: "4 min", "1 h 05 min". */
export function formatarDuracaoCurta(segundos: number): string {
  const minutos = Math.max(1, Math.round(segundos / 60));
  if (minutos < 60) return `${minutos} min`;
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')} min`;
}

/** Tempo do player: "3:42" ou "1:02:05". */
export function formatarTempoPlayer(segundos: number): string {
  const total = Math.max(0, Math.floor(segundos));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** "(81) 99999-9999" a partir de dígitos. Devolve o original se não tiver 10 ou 11 dígitos. */
export function formatarTelefone(valor: string): string {
  const d = valor.replace(/\D/g, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return valor;
}

export type Periodo = 'manha' | 'tarde' | 'noite';

/** Período do dia em Recife: manhã até 11h59, tarde até 17h59 (DESIGN_SYSTEM 18.1). */
export function periodoDoDia(agora: Date = new Date()): Periodo {
  const h = Number(horaNumerica.format(agora));
  if (h >= 5 && h < 12) return 'manha';
  if (h >= 12 && h < 18) return 'tarde';
  return 'noite';
}

export function saudacao(agora: Date = new Date()): string {
  return { manha: 'Bom dia', tarde: 'Boa tarde', noite: 'Boa noite' }[periodoDoDia(agora)];
}

/** Primeiro nome para saudações. */
export const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0] ?? nome;

/** Iniciais (até 2 letras) para avatar sem foto. */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  const primeira = partes[0]?.[0] ?? '';
  const ultima = partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? '') : '';
  return (primeira + ultima).toUpperCase();
}
