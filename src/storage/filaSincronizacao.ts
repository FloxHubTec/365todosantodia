/**
 * Fila de sincronização. Na Fase 1 apenas acumula operações; o envio ao servidor e a
 * resolução de conflitos (RN-13.4, PD-061) chegam na Fase 2.
 */
import { abrirBanco, type OperacaoFila } from './bancoLocal';

export async function listarPendentes(): Promise<OperacaoFila[]> {
  return (await abrirBanco()).getAll('fila_sincronizacao');
}

export async function contarPendentes(): Promise<number> {
  return (await abrirBanco()).count('fila_sincronizacao');
}
