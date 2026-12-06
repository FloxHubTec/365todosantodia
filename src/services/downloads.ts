/** Downloads autorizados (RN-03.5). O armazenamento definitivo de mídias chega no PROMPT 15. */
import { repositorios } from '@/adapters';
import type { Conteudo } from '@/types';

export const listarDownloads = (assinanteId: string) => repositorios.downloads.listar(assinanteId);
export const baixarConteudo = (assinanteId: string, conteudo: Conteudo, opcoes: { aoProgresso: (fracao: number) => void; sinal: AbortSignal }) =>
  repositorios.downloads.baixar(assinanteId, conteudo, opcoes);
export const obterArquivoBaixado = (assinanteId: string, conteudoId: string) => repositorios.downloads.obterArquivo(assinanteId, conteudoId);
export const removerDownload = (assinanteId: string, conteudoId: string) => repositorios.downloads.remover(assinanteId, conteudoId);
