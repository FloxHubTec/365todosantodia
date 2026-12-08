/**
 * Histórico financeiro da Fase 1 (PROMPT 12, seção 23): somente inserção, neste aparelho.
 * Separado para o checkout e a central financeira gravarem no mesmo lugar sem dependência circular.
 */
import { historicoSemente } from '@/mocks/financeiro';
import { criarRepositorioLocal } from '@/storage/repositorioLocal';
import type { HistoricoFinanceiro } from '@/types';

const historico = criarRepositorioLocal<HistoricoFinanceiro>('demo_historico_financeiro', { sincronizar: false });

export async function listarHistoricoFinanceiro(): Promise<HistoricoFinanceiro[]> {
  const locais = (await historico.listar().catch(() => [])).map((r) => r.dados);
  return [...historicoSemente, ...locais].sort((a, b) => b.em.localeCompare(a.em) || a.id.localeCompare(b.id));
}

/** Cada entrada tem id próprio: nada é sobrescrito. */
export async function registrarHistoricoFinanceiro(h: Omit<HistoricoFinanceiro, 'id' | 'em'> & { em?: string }): Promise<void> {
  const id = crypto.randomUUID();
  await historico.salvar(id, { ...h, id, em: h.em ?? new Date().toISOString() });
}
