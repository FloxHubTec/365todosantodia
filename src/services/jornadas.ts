/**
 * Liberação e progresso de séries, Travessias, retiros e treinamentos (PROMPT 06, seções 16
 * e 23). Funções puras e determinísticas: a mesma entrada dá sempre a mesma resposta. Na
 * Fase 2 o servidor valida a liberação; a interface só mostra quando cada etapa abre.
 */
import type { DataCivil, EtapaJornada, Jornada, ParticipacaoJornada } from '@/types';
import { dataCivil } from '@/utils/formatacao';
import { etapaNoPlano } from './elegibilidade';

export type EstadoEtapa = 'concluida' | 'disponivel' | 'bloqueada' | 'fora_do_plano';

export interface SituacaoEtapa {
  etapa: EtapaJornada;
  estado: EstadoEtapa;
  /** Aberta por último e ainda não concluída. */
  emAndamento: boolean;
  /** Quando abre, se a data é conhecida. */
  liberaEm: DataCivil | null;
  /** Motivo do bloqueio sem data: espera a anterior ou o começo da jornada. */
  aguarda: 'anterior' | 'inicio' | null;
}

export interface ResumoJornada {
  etapas: SituacaoEtapa[];
  /** Concluídas, entre as etapas incluídas no plano. */
  feitas: number;
  total: number;
  iniciada: boolean;
  concluida: boolean;
  /** Para "Continuar": a etapa aberta por último ou a primeira disponível não concluída. */
  proxima: SituacaoEtapa | null;
}

export function somarDias(data: DataCivil, dias: number): DataCivil {
  const [a, m, d] = data.split('-').map(Number);
  return new Date(Date.UTC(a ?? 1970, (m ?? 1) - 1, (d ?? 1) + dias)).toISOString().slice(0, 10);
}

export function situacaoDasEtapas(j: Jornada, participacao: ParticipacaoJornada | undefined, { hoje, planoId }: { hoje: DataCivil; planoId: string | null }): SituacaoEtapa[] {
  const inicioIndividual = participacao ? dataCivil(new Date(participacao.iniciadaEm)) : null;
  const lista: SituacaoEtapa[] = [];
  j.etapas.forEach((e, i) => {
    const base = { etapa: e, emAndamento: false, liberaEm: null, aguarda: null } satisfies Omit<SituacaoEtapa, 'estado'>;
    if (!etapaNoPlano(j, e, planoId)) return lista.push({ ...base, estado: 'fora_do_plano' });
    if (participacao?.etapasConcluidas[e.id]) return lista.push({ ...base, estado: 'concluida' });
    const porData = (liberaEm: DataCivil | null): SituacaoEtapa => ({ ...base, liberaEm, estado: !liberaEm || hoje >= liberaEm ? 'disponivel' : 'bloqueada' });
    let situacao: SituacaoEtapa;
    switch (j.liberacao.modo) {
      case 'imediata':
        situacao = { ...base, estado: 'disponivel' };
        break;
      case 'sequencial': {
        const anterior = lista[i - 1];
        const livre = !anterior || anterior.estado === 'concluida' || anterior.estado === 'fora_do_plano';
        situacao = livre ? { ...base, estado: 'disponivel' } : { ...base, estado: 'bloqueada', aguarda: 'anterior' };
        break;
      }
      case 'diaria':
        situacao = inicioIndividual ? porData(somarDias(inicioIndividual, i)) : i === 0 ? { ...base, estado: 'disponivel' } : { ...base, estado: 'bloqueada', aguarda: 'inicio' };
        break;
      case 'datas':
        situacao = porData(e.liberaEm);
        break;
      case 'calendario_coletivo':
        situacao = porData(j.liberacao.inicioColetivo ? somarDias(j.liberacao.inicioColetivo, i) : null);
        break;
    }
    situacao.emAndamento = situacao.estado === 'disponivel' && participacao?.ultimaEtapaId === e.id;
    return lista.push(situacao);
  });
  return lista;
}

export function resumoJornada(j: Jornada, participacao: ParticipacaoJornada | undefined, contexto: { hoje: DataCivil; planoId: string | null }): ResumoJornada {
  const etapas = situacaoDasEtapas(j, participacao, contexto);
  const incluidas = etapas.filter((e) => e.estado !== 'fora_do_plano');
  const feitas = incluidas.filter((e) => e.estado === 'concluida').length;
  const total = incluidas.length;
  const proxima = etapas.find((e) => e.emAndamento) ?? etapas.find((e) => e.estado === 'disponivel') ?? null;
  return { etapas, feitas, total, iniciada: Boolean(participacao), concluida: Boolean(participacao?.concluidaEm) || (total > 0 && feitas === total), proxima };
}

/** Ao concluir uma etapa: marca a jornada concluída quando todas as etapas do plano estão feitas. */
export function concluirEtapaNaParticipacao(j: Jornada, p: ParticipacaoJornada, etapaId: string, planoId: string | null, agora = new Date().toISOString()): ParticipacaoJornada {
  const etapasConcluidas = { ...p.etapasConcluidas, [etapaId]: p.etapasConcluidas[etapaId] ?? agora };
  const todas = j.etapas.filter((e) => etapaNoPlano(j, e, planoId)).every((e) => etapasConcluidas[e.id]);
  return { ...p, etapasConcluidas, atualizadoEm: agora, ultimaEtapaId: etapaId, concluidaEm: p.concluidaEm ?? (todas ? agora : null) };
}
