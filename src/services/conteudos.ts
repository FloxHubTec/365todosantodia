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
/** Áudio que abre a tela Hoje todos os dias, marcado no cadastro do conteúdo. */
export async function obterBoasVindas() {
  const audios = await repositorios.conteudos.listar({});
  return audios.find((c) => c.tipoMidia === 'audio' && c.espacos.includes('boas_vindas') && !c.indisponivel) ?? null;
}
export const listarAutores = () => repositorios.conteudos.listarAutores();
export const listarJornadas = (filtro?: FiltroJornadas) => repositorios.conteudos.listarJornadas(filtro);
export const obterJornada = (slug: string, opcoes?: OpcoesVisibilidade) => repositorios.conteudos.obterJornada(slug, opcoes);
export const obterEtapa = (etapaId: string, opcoes?: OpcoesVisibilidade) => repositorios.conteudos.obterEtapa(etapaId, opcoes);
export const obterVitrine = () => repositorios.conteudos.obterVitrine();
export const buscarConteudos = (consulta: ConsultaBusca) => repositorios.conteudos.buscar(consulta);
export const listarMidias = () => repositorios.conteudos.listarMidias();
export const obterEvangelho = (data: DataCivil) => repositorios.conteudos.obterEvangelho(data);
export const listarHomilias = (ate: DataCivil) => repositorios.conteudos.listarHomilias(ate);
export const obterMensagemDoDia = (data: DataCivil) => repositorios.conteudos.obterMensagemDoDia(data);

/** Endereço já utilizável: link da web, arquivo do próprio site, cópia baixada no aparelho. */
export const enderecoDireto = (url: string) => /^(https?:|blob:|data:|\/)/.test(url);

const linksTemporarios = new Map<string, { url: string; expiraEm: number }>();

/**
 * Endereço para tocar ou abrir o arquivo de um conteúdo. Arquivos enviados pelo painel ficam
 * numa pasta protegida e só abrem por um link temporário, pedido ao servidor e guardado até
 * pouco antes de vencer.
 */
export async function origemDoArquivo(conteudoId: string, url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  if (enderecoDireto(url)) return url;
  const guardado = linksTemporarios.get(conteudoId);
  if (guardado && guardado.expiraEm > Date.now()) return guardado.url;
  const { url: link, expiraEmSegundos } = await repositorios.conteudos.urlDoArquivo(conteudoId);
  linksTemporarios.set(conteudoId, { url: link, expiraEm: Date.now() + Math.max(0, expiraEmSegundos - 30) * 1000 });
  return link;
}

/** Sugestões pelo que a pessoa salvou ou acompanhou (PROMPT 11, seção 11). Nada de diário ou humor. */
export async function recomendarParaVoce(entrada: Omit<EntradaRecomendacao, 'conteudos' | 'categorias'>) {
  const [conteudos, categorias] = await Promise.all([listarConteudos({}), listarCategorias()]);
  return recomendarConteudos({ ...entrada, conteudos, categorias });
}
