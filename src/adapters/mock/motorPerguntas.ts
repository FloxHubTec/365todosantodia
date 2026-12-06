/**
 * Escolha da pergunta do dia (PROMPT 07, seção 7). Função pura e determinística. Prioridade:
 * 1. data específica; 2. calendário editorial; 3. jornada em andamento; 4. tema do período;
 * 5. atemporal. Diferente dos áudios (RN-04), uma pergunta atemporal pode voltar depois que
 * todas foram usadas: refletir de novo sobre a mesma pergunta tem valor. Jornada e tema não
 * se repetem. A escolha é gravada pelo adaptador, para não mudar ao recarregar a página.
 * Fase 2: a mesma regra no servidor, integrada ao motor de distribuição (PROMPT 11).
 */
import type { AtribuicaoPergunta, DataCivil, Id, ModoPergunta, PerguntaDiario, ProgramacaoPergunta } from '@/types';

export interface EntradaPergunta {
  /** Já filtradas por publicação e plano. */
  perguntas: PerguntaDiario[];
  programacao: ProgramacaoPergunta[];
  data: DataCivil;
  jornadasAtivas: Id[];
  /** Perguntas já entregues a esta pessoa, em qualquer dia. */
  anteriores: AtribuicaoPergunta[];
}

export function escolherPergunta({ perguntas, programacao, data, jornadasAtivas, anteriores }: EntradaPergunta): { pergunta: PerguntaDiario; regra: ModoPergunta } | null {
  const usadas = new Set(anteriores.map((a) => a.perguntaId));
  const porId = new Map(perguntas.map((p) => [p.id, p]));

  const doDia = perguntas.find((p) => p.modo === 'data_especifica' && p.dataReferencia === data);
  if (doDia) return { pergunta: doDia, regra: 'data_especifica' };

  const programada = programacao.find((p) => p.data === data);
  const daProgramacao = programada ? porId.get(programada.perguntaId) : undefined;
  if (daProgramacao) return { pergunta: daProgramacao, regra: 'calendario' };

  const daJornada = perguntas.find((p) => p.modo === 'jornada' && p.jornadaId && jornadasAtivas.includes(p.jornadaId) && !usadas.has(p.id));
  if (daJornada) return { pergunta: daJornada, regra: 'jornada' };

  const tematica = perguntas.find((p) => p.modo === 'tematica' && p.janela && data >= p.janela.inicio && data <= p.janela.fim && !usadas.has(p.id));
  if (tematica) return { pergunta: tematica, regra: 'tematica' };

  const atemporais = perguntas.filter((p) => p.modo === 'atemporal');
  const inedita = atemporais.find((p) => !usadas.has(p.id));
  if (inedita) return { pergunta: inedita, regra: 'atemporal' };
  // Todas já usadas: volta a que foi entregue há mais tempo.
  const ultimaVez = new Map<Id, DataCivil>();
  for (const a of anteriores) if ((ultimaVez.get(a.perguntaId) ?? '') < a.data) ultimaVez.set(a.perguntaId, a.data);
  const maisAntiga = [...atemporais].sort((a, b) => (ultimaVez.get(a.id) ?? '').localeCompare(ultimaVez.get(b.id) ?? ''))[0];
  return maisAntiga ? { pergunta: maisAntiga, regra: 'atemporal' } : null;
}
