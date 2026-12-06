/** Acervo publicado: conteúdos, categorias, autores, jornadas, Evangelho e mensagem do dia. */
import { repositorios } from '@/adapters';
import type { FiltroConteudos } from '@/adapters/contratos';
import type { Conteudo, DataCivil, Jornada, ModuloConteudo } from '@/types';

export type { FiltroConteudos } from '@/adapters/contratos';

export const listarCategorias = (modulo?: ModuloConteudo) => repositorios.categorias.listar(modulo);
export const listarConteudos = (filtro: FiltroConteudos) => repositorios.conteudos.listar(filtro);
export const obterConteudo = (id: string) => repositorios.conteudos.obter(id);
export const listarAutores = () => repositorios.conteudos.listarAutores();
export const listarJornadas = (modulo?: ModuloConteudo) => repositorios.conteudos.listarJornadas(modulo);
export const obterJornada = (slug: string) => repositorios.conteudos.obterJornada(slug);
export const obterEvangelho = (data: DataCivil) => repositorios.conteudos.obterEvangelho(data);
export const obterMensagemDoDia = (data: DataCivil) => repositorios.conteudos.obterMensagemDoDia(data);

/**
 * O plano do assinante libera este conteúdo ou jornada? Vazio = todos os planos.
 * Regra de interface; na Fase 2 o servidor só entrega arquivos autorizados (RN-02.7).
 */
export function liberadoNoPlano(item: Pick<Conteudo | Jornada, 'planosAutorizados'>, planoId: string | null): boolean {
  return item.planosAutorizados.length === 0 || (planoId !== null && item.planosAutorizados.includes(planoId));
}
