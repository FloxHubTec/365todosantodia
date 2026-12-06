/** Áudio do dia pelo Motor de Distribuição (RN-04). Fase 1: simulado no aparelho. */
import { repositorios } from '@/adapters';
import type { DataCivil } from '@/types';

export const obterAudioDoDia = (assinanteId: string, data: DataCivil) => repositorios.distribuicao.obterAudioDoDia(assinanteId, data);
export const listarHistoricoDistribuicao = (assinanteId: string) => repositorios.distribuicao.listarHistorico(assinanteId);
