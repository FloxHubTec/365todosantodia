/** Acervo publicado: conteúdos, coleções, categorias, autores, busca, vitrine, Evangelho e mensagem do dia. */
import { repositorios } from '@/adapters';
import type { FiltroConteudos, FiltroJornadas, OpcoesVisibilidade } from '@/adapters/contratos';
import type { ConsultaBusca, DataCivil, ModuloConteudo } from '@/types';
import { recomendarConteudos, type EntradaRecomendacao } from '@/utils/recomendacoes';

export type { FiltroConteudos, FiltroJornadas, OpcoesVisibilidade } from '@/adapters/contratos';
export { liberadoNoPlano } from './elegibilidade';

export const listarCategorias = (modulo?: ModuloConteudo) => repositorios.categorias.listar(modulo);
export const listarConteudos = (filtro: FiltroConteudos) => repositorios.conteudos.listar(filtro);
export const obterConteudo = (id: string, opcoes?: OpcoesVisibilidade) => repositorios.conteudos.obter(id, opcoes);
export const listarAutores = () => repositorios.conteudos.listarAutores();
export const listarJornadas = (filtro?: FiltroJornadas) => repositorios.conteudos.listarJornadas(filtro);
export const obterJornada = (slug: string, opcoes?: OpcoesVisibilidade) => repositorios.conteudos.obterJornada(slug, opcoes);
export const obterEtapa = (etapaId: string, opcoes?: OpcoesVisibilidade) => repositorios.conteudos.obterEtapa(etapaId, opcoes);
export const obterVitrine = () => repositorios.conteudos.obterVitrine();
export const buscarConteudos = (consulta: ConsultaBusca) => repositorios.conteudos.buscar(consulta);
export const listarMidias = () => repositorios.conteudos.listarMidias();
export const obterEvangelho = (data: DataCivil) => repositorios.conteudos.obterEvangelho(data);
export const obterMensagemDoDia = (data: DataCivil) => repositorios.conteudos.obterMensagemDoDia(data);

/** Sugestões pelo que a pessoa salvou ou acompanhou (PROMPT 11, seção 11). Nada de diário ou humor. */
export async function recomendarParaVoce(entrada: Omit<EntradaRecomendacao, 'conteudos' | 'categorias'>) {
  const [conteudos, categorias] = await Promise.all([listarConteudos({}), listarCategorias()]);
  return recomendarConteudos({ ...entrada, conteudos, categorias });
}
