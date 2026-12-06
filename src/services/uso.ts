/** Favoritos, progresso, práticas e humor do próprio assinante. */
import { repositorios } from '@/adapters';
import type { DataCivil, PraticaRealizada, ProgressoConteudo, RegistroHumor } from '@/types';

/**
 * Regra de conclusão (DT-043): ouvir até 90% da duração ou chegar ao fim. Abrir a página
 * não conclui. Valor configurável, a validar com a responsável (PD-094).
 */
export const LIMIAR_CONCLUSAO = 0.9;
export const atingiuConclusao = (posicao: number, duracao: number) => duracao > 0 && posicao / duracao >= LIMIAR_CONCLUSAO;

export const listarFavoritos = (assinanteId: string) => repositorios.uso.listarFavoritos(assinanteId);
export const definirFavorito = (assinanteId: string, conteudoId: string, favorito: boolean) => repositorios.uso.definirFavorito(assinanteId, conteudoId, favorito);
export const listarProgresso = (assinanteId: string) => repositorios.uso.listarProgresso(assinanteId);
export const salvarProgresso = (assinanteId: string, progresso: ProgressoConteudo) => repositorios.uso.salvarProgresso(assinanteId, progresso);
export const listarPraticas = (assinanteId: string) => repositorios.uso.listarPraticas(assinanteId);
export const registrarPratica = (assinanteId: string, pratica: PraticaRealizada) => repositorios.uso.registrarPratica(assinanteId, pratica);
export const obterHumor = (assinanteId: string, data: DataCivil) => repositorios.uso.obterHumor(assinanteId, data);
export const salvarHumor = (assinanteId: string, registro: RegistroHumor) => repositorios.uso.salvarHumor(assinanteId, registro);
