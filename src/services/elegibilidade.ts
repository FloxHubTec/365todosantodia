/**
 * Situação de acesso do assinante a um conteúdo, coleção ou etapa (PROMPT 06, seção 26).
 * Diferente do estado editorial: aqui tudo já está publicado; a pergunta é se esta pessoa,
 * com este plano, neste dia, pode abrir. Regra de interface da Fase 1: na Fase 2 o servidor
 * só entrega arquivos autorizados (RN-02.7).
 */
import type { Conteudo, DataCivil, EtapaJornada, Jornada } from '@/types';

/** Vazio = todos os planos. */
export function liberadoNoPlano(item: { planosAutorizados: string[] }, planoId: string | null): boolean {
  return item.planosAutorizados.length === 0 || (planoId !== null && item.planosAutorizados.includes(planoId));
}

export type SituacaoAcesso =
  | { situacao: 'liberado' }
  | { situacao: 'outro_plano' }
  | { situacao: 'indisponivel' }
  | { situacao: 'antes_do_periodo'; inicio: DataCivil }
  | { situacao: 'periodo_encerrado'; fim: DataCivil };

export interface ContextoAcesso {
  planoId: string | null;
  hoje: DataCivil;
}

export function acessoAoConteudo(c: Pick<Conteudo, 'planosAutorizados' | 'indisponivel' | 'validadeAte'>, { planoId, hoje }: ContextoAcesso): SituacaoAcesso {
  if (c.indisponivel || (c.validadeAte !== null && hoje > c.validadeAte)) return { situacao: 'indisponivel' };
  if (!liberadoNoPlano(c, planoId)) return { situacao: 'outro_plano' };
  return { situacao: 'liberado' };
}

/** Sazonal fora do período não aparece como atual (RN-03, seção 17 do PROMPT 06). */
export function acessoAJornada(j: Pick<Jornada, 'planosAutorizados' | 'janela' | 'acessoAposPeriodo'>, { planoId, hoje }: ContextoAcesso): SituacaoAcesso {
  if (!liberadoNoPlano(j, planoId)) return { situacao: 'outro_plano' };
  if (j.janela && hoje < j.janela.inicio) return { situacao: 'antes_do_periodo', inicio: j.janela.inicio };
  if (j.janela && hoje > j.janela.fim && !j.acessoAposPeriodo) return { situacao: 'periodo_encerrado', fim: j.janela.fim };
  return { situacao: 'liberado' };
}

/** Uma etapa pode ter planos próprios, além dos da coleção. */
export const etapaNoPlano = (j: Pick<Jornada, 'planosAutorizados'>, e: Pick<EtapaJornada, 'planosAutorizados'>, planoId: string | null) => liberadoNoPlano(j, planoId) && liberadoNoPlano(e, planoId);
