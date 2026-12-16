/**
 * Sincronização da fila local.
 * Sem provedor real, não há o que enviar: a demonstração usa a fila só localmente.
 */
import { repositorios } from '@/adapters';

export async function sincronizarPendentes(): Promise<{ enviados: number; falhas: number }> {
  return (await repositorios.sincronizacao?.sincronizarPendentes()) ?? { enviados: 0, falhas: 0 };
}
