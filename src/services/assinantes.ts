/**
 * Consulta de assinantes. Listas e indicadores usam a mesma consulta (RN-06.5, DT-008):
 * o número de um cartão sempre bate com a lista filtrada que ele abre.
 */
import { repositorios } from '@/adapters';
import type { FiltroAssinantes } from '@/adapters/contratos';
import type { Paginacao, SituacaoAssinatura } from '@/types';

export type { AssinanteResumo, FiltroAssinantes } from '@/adapters/contratos';

export const listarAssinantes = (filtro: FiltroAssinantes, paginacao: Paginacao) => repositorios.assinantes.listar(filtro, paginacao);
export const obterAssinante = (id: string) => repositorios.assinantes.obter(id);

export async function contarAssinantes(filtro: FiltroAssinantes = {}): Promise<number> {
  return (await listarAssinantes(filtro, { pagina: 1, tamanho: 1 })).total;
}

export interface TotaisAssinantes {
  total: number;
  ativa: number;
  em_atraso: number;
  pendente: number;
}

export async function carregarTotaisAssinantes(): Promise<TotaisAssinantes> {
  const porSituacao = (situacao: SituacaoAssinatura) => contarAssinantes({ situacao });
  const [total, ativa, em_atraso, pendente] = await Promise.all([contarAssinantes(), porSituacao('ativa'), porSituacao('em_atraso'), porSituacao('pendente')]);
  return { total, ativa, em_atraso, pendente };
}

export const atualizarFoto = (assinanteId: string, fotoUrl: string | null) => repositorios.assinantes.atualizarFoto(assinanteId, fotoUrl);
