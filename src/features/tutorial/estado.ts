import { lerPreferencia, salvarPreferencia } from '@/storage/preferenciasLocais';

/** Situação da apresentação neste aparelho (Fase 1: só local). */
export interface EstadoTutorial {
  situacao: 'nao_iniciado' | 'em_andamento' | 'concluido' | 'pulado';
  /** Índice da etapa em que a pessoa parou. */
  etapa: number;
}

const CHAVE = 'tutorial';
const INICIAL: EstadoTutorial = { situacao: 'nao_iniciado', etapa: 0 };

function ehEstado(v: unknown): v is EstadoTutorial {
  if (typeof v !== 'object' || v === null) return false;
  const e = v as Record<string, unknown>;
  return ['nao_iniciado', 'em_andamento', 'concluido', 'pulado'].includes(e.situacao as string) && Number.isInteger(e.etapa);
}

export const lerEstadoTutorial = (): EstadoTutorial => lerPreferencia(CHAVE, ehEstado) ?? INICIAL;
export const salvarEstadoTutorial = (estado: EstadoTutorial) => salvarPreferencia(CHAVE, estado);
/** Já viu ou decidiu pular: não oferecer de novo automaticamente. */
export const tutorialResolvido = () => ['concluido', 'pulado'].includes(lerEstadoTutorial().situacao);
