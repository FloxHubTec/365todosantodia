/** Favoritos, progresso, práticas e humor do próprio assinante. */
import { repositorios } from '@/adapters';
import type { AnotacaoAula, DataCivil, ParticipacaoJornada, PraticaRealizada, ProgressoConteudo, RegistroHumor, TipoFavorito } from '@/types';

/**
 * Regra de conclusão (DT-043): ouvir até 90% da duração ou chegar ao fim. Abrir a página
 * não conclui. Valor configurável, a validar com a responsável (PD-094).
 */
export const LIMIAR_CONCLUSAO = 0.9;
export const atingiuConclusao = (posicao: number, duracao: number) => duracao > 0 && posicao / duracao >= LIMIAR_CONCLUSAO;

export const listarFavoritos = (assinanteId: string) => repositorios.uso.listarFavoritos(assinanteId);
export const definirFavorito = (assinanteId: string, itemId: string, favorito: boolean, tipo: TipoFavorito = 'conteudo') => repositorios.uso.definirFavorito(assinanteId, itemId, favorito, tipo);
export const listarParticipacoes = (assinanteId: string) => repositorios.uso.listarParticipacoes(assinanteId);
export const salvarParticipacao = (assinanteId: string, participacao: ParticipacaoJornada) => repositorios.uso.salvarParticipacao(assinanteId, participacao);
export const obterAnotacao = (assinanteId: string, etapaId: string) => repositorios.uso.obterAnotacao(assinanteId, etapaId);
export const salvarAnotacao = (assinanteId: string, anotacao: AnotacaoAula) => repositorios.uso.salvarAnotacao(assinanteId, anotacao);
export const listarProgresso = (assinanteId: string) => repositorios.uso.listarProgresso(assinanteId);
export const salvarProgresso = (assinanteId: string, progresso: ProgressoConteudo) => repositorios.uso.salvarProgresso(assinanteId, progresso);
export const listarPraticas = (assinanteId: string) => repositorios.uso.listarPraticas(assinanteId);
export const registrarPratica = (assinanteId: string, pratica: PraticaRealizada) => repositorios.uso.registrarPratica(assinanteId, pratica);
export const obterHumor = (assinanteId: string, data: DataCivil) => repositorios.uso.obterHumor(assinanteId, data);
export const salvarHumor = (assinanteId: string, registro: RegistroHumor) => repositorios.uso.salvarHumor(assinanteId, registro);
