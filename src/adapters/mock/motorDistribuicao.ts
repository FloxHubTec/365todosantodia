/**
 * Simulação do Motor de Distribuição 365 para o espaço "áudio do dia" (RN-04, ordem
 * proposta). Regra pura e determinística: mesma entrada, mesma saída. Na Fase 2 a decisão
 * acontece no servidor, que grava a distribuição com chave única (RN-04.9).
 */
import type { Conteudo, DataCivil, Distribuicao, EspacoDistribuicao } from '@/types';
import { planoLibera } from '@/utils/acessoInstitucional';

export interface EntradaMotor {
  assinanteId: string;
  data: DataCivil;
  espaco: EspacoDistribuicao;
  /** Plano vigente do titular; null sem assinatura; ACESSO_INSTITUCIONAL para contas administrativas. */
  planoId: string | null;
  conteudos: Conteudo[];
  /** Histórico de distribuição deste assinante, em qualquer espaço. */
  historico: Distribuicao[];
  calendario: Array<{ data: DataCivil; espaco: EspacoDistribuicao; conteudoId: string }>;
}

export type DecisaoMotor = Pick<Distribuicao, 'conteudoId' | 'regra'> & { reaproveitada: boolean };

const porProducao = (a: Conteudo, b: Conteudo) => a.dataProducao.localeCompare(b.dataProducao) || a.id.localeCompare(b.id);

export function decidirDistribuicao(e: EntradaMotor): DecisaoMotor {
  // 1. Idempotência: o mesmo dia devolve a mesma decisão, inclusive "sem inédito".
  const existente = e.historico.find((d) => d.data === e.data && d.espaco === e.espaco);
  if (existente) return { conteudoId: existente.conteudoId, regra: existente.regra, reaproveitada: true };

  // Receber conta como distribuição, tendo ouvido ou não (RN-04.3).
  const recebidos = new Set(e.historico.flatMap((d) => (d.conteudoId ? [d.conteudoId] : [])));
  const elegiveis = e.conteudos.filter(
    (c) =>
      c.statusEditorial === 'publicado' &&
      c.espacos.includes(e.espaco) &&
      c.dataPublicacao <= e.data &&
      (c.validadeAte === null || c.validadeAte >= e.data) &&
      planoLibera(c.planosAutorizados, e.planoId) &&
      !recebidos.has(c.id),
  );
  const decidir = (conteudo: Conteudo | undefined, regra: Distribuicao['regra']): DecisaoMotor | null =>
    conteudo ? { conteudoId: conteudo.id, regra, reaproveitada: false } : null;

  return (
    // 2. Data específica (Natal, Sexta-feira Santa).
    decidir(
      elegiveis.find((c) => c.classificacaoTemporal === 'data_especifica' && c.dataEspecifica === e.data),
      'data_especifica',
    ) ??
    // 3. Calendário editorial do dia.
    decidir(
      elegiveis.find((c) => e.calendario.some((p) => p.data === e.data && p.espaco === e.espaco && p.conteudoId === c.id)),
      'calendario',
    ) ??
    // 4. Sazonal dentro da janela (nunca fora dela).
    decidir(
      elegiveis.filter((c) => c.classificacaoTemporal === 'sazonal' && c.janela && c.janela.inicio <= e.data && e.data <= c.janela.fim).sort(porProducao)[0],
      'sazonal',
    ) ??
    // 5. Atemporal (e exclusivo do plano) com reutilização permitida, mais antigo primeiro.
    decidir(
      elegiveis.filter((c) => (c.classificacaoTemporal === 'atemporal' || c.classificacaoTemporal === 'exclusivo') && c.reutilizavel).sort(porProducao)[0],
      'atemporal',
    ) ?? {
      // 6. Nada inédito: não repetir automaticamente (RN-04.10).
      conteudoId: null,
      regra: 'sem_inedito',
      reaproveitada: false,
    }
  );
}
