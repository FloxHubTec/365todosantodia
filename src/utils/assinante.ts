import type { NumeroAssinante } from '@/types';

const PADRAO = /^365-[1-9]\d{7}$/;

/** Valida o formato 365-XXXXXXXX (RN-01.2, RN-01.7). Não verifica unicidade (backend na Fase 2). */
export function ehNumeroAssinanteValido(valor: string): valor is NumeroAssinante {
  return PADRAO.test(valor);
}
