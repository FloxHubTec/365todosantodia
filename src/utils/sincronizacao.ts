/**
 * Conflitos de sincronização (PROMPT 15, seções 18 e 19). Preparação da Fase 2: decide o que fazer
 * quando o mesmo registro mudou neste aparelho e no servidor. Nunca sobrescreve em silêncio
 * registros pessoais: na dúvida, guarda as duas versões e pede escolha à pessoa.
 * Nada aqui envia, recebe ou grava: só classifica.
 */
export interface VersaoRegistro {
  id: string;
  /** Contador que cresce a cada gravação naquele lado. */
  versao: number;
  atualizadoEm: string;
  excluido: boolean;
  /** Impressão dos dados, para saber se as duas versões são iguais. */
  impressao: string;
}

export type ResultadoSincronizacao =
  | { acao: 'nada' }
  | { acao: 'enviar' }
  | { acao: 'receber' }
  | { acao: 'duplicidade'; texto: string }
  | { acao: 'conflito'; motivo: 'edicao_concorrente' | 'exclusao_concorrente' | 'versao_desatualizada'; texto: string };

/**
 * `base` é a última versão que os dois lados tinham em comum (null quando o registro nasceu só
 * aqui ou só lá). Regras:
 * - mesmo conteúdo dos dois lados: nada a fazer (ou duplicidade, quando nasceram separados);
 * - só um lado mudou desde a base: esse lado vence (enviar ou receber);
 * - os dois mudaram: conflito; registro pessoal guarda as duas versões até a pessoa escolher;
 * - um lado excluiu e o outro editou: conflito, nunca exclusão silenciosa.
 */
export function compararVersoes(local: VersaoRegistro | null, remoto: VersaoRegistro | null, base: VersaoRegistro | null): ResultadoSincronizacao {
  if (!local && !remoto) return { acao: 'nada' };
  if (local && !remoto) return base ? { acao: 'conflito', motivo: 'exclusao_concorrente', texto: 'O registro foi excluído em outro aparelho e mudou neste. As duas versões ficam guardadas.' } : { acao: 'enviar' };
  if (!local && remoto) return { acao: 'receber' };
  const l = local as VersaoRegistro;
  const r = remoto as VersaoRegistro;
  if (l.impressao === r.impressao && l.excluido === r.excluido) return base ? { acao: 'nada' } : { acao: 'duplicidade', texto: 'O mesmo registro foi criado nos dois aparelhos. Fica uma cópia só.' };
  const mudouLocal = !base || l.versao !== base.versao || l.impressao !== base.impressao || l.excluido !== base.excluido;
  const mudouRemoto = !base || r.versao !== base.versao || r.impressao !== base.impressao || r.excluido !== base.excluido;
  if (mudouLocal && !mudouRemoto) return { acao: 'enviar' };
  if (!mudouLocal && mudouRemoto) return { acao: 'receber' };
  if (l.excluido !== r.excluido) return { acao: 'conflito', motivo: 'exclusao_concorrente', texto: 'Um aparelho excluiu e o outro alterou. As duas versões ficam guardadas até você escolher.' };
  if (base && l.versao < base.versao) return { acao: 'conflito', motivo: 'versao_desatualizada', texto: 'Este aparelho estava com uma versão antiga. As duas versões ficam guardadas até você escolher.' };
  return { acao: 'conflito', motivo: 'edicao_concorrente', texto: 'O registro mudou nos dois aparelhos. As duas versões ficam guardadas até você escolher.' };
}

/** Operação que falhou: tenta de novo com espera crescente, sem perder o registro local. */
export function proximaTentativa(tentativas: number, agora: Date): Date {
  const minutos = Math.min(60, 2 ** Math.max(0, tentativas));
  return new Date(agora.getTime() + minutos * 60_000);
}
