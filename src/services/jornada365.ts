/**
 * Minha Jornada 365, Meu progresso e Meu histórico (PROMPT 08, seções 8 a 11). Tudo é
 * calculado dos registros de uso que já existem (progresso, práticas e participações), sem
 * cópia. Indicadores e histórico usam a mesma lista de registros: o número de cada indicador
 * é a quantidade de itens que ele abre (RN-06.5). Nada aqui avalia fé, emoção ou evolução.
 * O diário não entra: é privado e tem espaço próprio.
 */
import type { Conteudo, DataISO, Jornada, ParticipacaoJornada, PraticaRealizada, ProgressoConteudo, TipoJornada, TipoMidia } from '@/types';
import { dataCivil } from '@/utils/formatacao';

export type CategoriaRegistro = 'conteudo_acessado' | 'conteudo_concluido' | 'pratica' | 'etapa_concluida' | 'jornada_iniciada' | 'jornada_concluida';

export interface RegistroAtividade {
  chave: string;
  categoria: CategoriaRegistro;
  em: DataISO;
  /** Item de origem, para abrir de novo. */
  conteudoId: string | null;
  jornadaId: string | null;
  etapaId: string | null;
  tipoMidia: TipoMidia | null;
  tipoJornada: TipoJornada | null;
  titulo: string;
  /** Coleção de origem, quando houver. */
  contexto: string | null;
  pratica: PraticaRealizada['tipo'] | null;
}

export interface FontesJornada {
  progresso: ProgressoConteudo[];
  praticas: PraticaRealizada[];
  participacoes: ParticipacaoJornada[];
  conteudos: Conteudo[];
  jornadas: Jornada[];
}

/** Lista única, mais recentes primeiro. O progresso guarda só o último acesso de cada conteúdo. */
export function montarRegistros({ progresso, praticas, participacoes, conteudos, jornadas }: FontesJornada): RegistroAtividade[] {
  const conteudo = new Map(conteudos.map((c) => [c.id, c]));
  const jornada = new Map(jornadas.map((j) => [j.id, j]));
  const lista: RegistroAtividade[] = [];
  const base = { conteudoId: null, jornadaId: null, etapaId: null, tipoMidia: null, tipoJornada: null, contexto: null, pratica: null };

  for (const p of progresso) {
    const c = conteudo.get(p.conteudoId);
    if (!c) continue;
    const dados = { ...base, conteudoId: c.id, tipoMidia: c.tipoMidia, titulo: c.titulo };
    lista.push({ ...dados, chave: `acesso:${c.id}`, categoria: 'conteudo_acessado', em: p.atualizadoEm });
    if (p.concluidoEm) lista.push({ ...dados, chave: `fim:${c.id}`, categoria: 'conteudo_concluido', em: p.concluidoEm });
  }
  for (const p of praticas) {
    const c = conteudo.get(p.conteudoId);
    lista.push({ ...base, chave: `pratica:${p.tipo}:${p.data}`, categoria: 'pratica', em: p.realizadaEm, conteudoId: p.conteudoId, titulo: c?.titulo ?? '', pratica: p.tipo });
  }
  for (const p of participacoes) {
    const j = jornada.get(p.jornadaId);
    if (!j) continue;
    const dados = { ...base, jornadaId: j.id, tipoJornada: j.tipo, titulo: j.titulo };
    lista.push({ ...dados, chave: `inicio:${j.id}`, categoria: 'jornada_iniciada', em: p.iniciadaEm });
    if (p.concluidaEm) lista.push({ ...dados, chave: `conclusao:${j.id}`, categoria: 'jornada_concluida', em: p.concluidaEm });
    for (const [etapaId, em] of Object.entries(p.etapasConcluidas)) {
      const e = j.etapas.find((x) => x.id === etapaId);
      if (e) lista.push({ ...dados, chave: `etapa:${j.id}:${etapaId}`, categoria: 'etapa_concluida', em, etapaId, titulo: e.titulo, contexto: j.titulo });
    }
  }
  return lista.sort((a, b) => b.em.localeCompare(a.em));
}

export type Periodo = 'mes' | '30dias' | 'ano' | 'tudo';

export const PERIODOS: Array<{ valor: Periodo; texto: string }> = [
  { valor: 'mes', texto: 'Este mês' },
  { valor: '30dias', texto: 'Últimos 30 dias' },
  { valor: 'ano', texto: 'Este ano' },
  { valor: 'tudo', texto: 'Desde meu ingresso' },
];

/** Primeiro dia civil do período (America/Recife). Null: sem limite. */
export function inicioDoPeriodo(periodo: Periodo, agora: Date = new Date()): string | null {
  const hoje = dataCivil(agora);
  if (periodo === 'mes') return `${hoje.slice(0, 7)}-01`;
  if (periodo === 'ano') return `${hoje.slice(0, 4)}-01-01`;
  if (periodo === '30dias') return dataCivil(new Date(agora.getTime() - 29 * 86_400_000));
  return null;
}

export const noPeriodo = (r: Pick<RegistroAtividade, 'em'>, inicio: string | null) => !inicio || dataCivil(new Date(r.em)) >= inicio;

const ehColecaoDeAulas = (t: TipoJornada | null) => t === 'serie' || t === 'curso' || t === 'treinamento';

/** Indicadores: cada um é um filtro sobre a mesma lista de registros. */
export const INDICADORES = [
  { id: 'audios', rotulo: 'Áudios ouvidos até o fim', filtro: (r: RegistroAtividade) => r.categoria === 'conteudo_concluido' && r.tipoMidia === 'audio' },
  { id: 'videos', rotulo: 'Vídeos assistidos até o fim', filtro: (r: RegistroAtividade) => r.categoria === 'conteudo_concluido' && r.tipoMidia === 'video' },
  { id: 'reflexoes', rotulo: 'Reflexões e leituras abertas', filtro: (r: RegistroAtividade) => r.categoria === 'conteudo_acessado' && r.tipoMidia === 'texto' },
  { id: 'ebooks', rotulo: 'E-books e PDFs abertos', filtro: (r: RegistroAtividade) => r.categoria === 'conteudo_acessado' && r.tipoMidia === 'pdf' },
  { id: 'praticas', rotulo: 'Práticas espirituais registradas', filtro: (r: RegistroAtividade) => r.categoria === 'pratica' },
  { id: 'aulas', rotulo: 'Aulas concluídas', filtro: (r: RegistroAtividade) => r.categoria === 'etapa_concluida' && ehColecaoDeAulas(r.tipoJornada) },
  { id: 'series', rotulo: 'Séries e treinamentos concluídos', filtro: (r: RegistroAtividade) => r.categoria === 'jornada_concluida' && ehColecaoDeAulas(r.tipoJornada) },
  { id: 'travessias-iniciadas', rotulo: 'Travessias iniciadas', filtro: (r: RegistroAtividade) => r.categoria === 'jornada_iniciada' && r.tipoJornada === 'travessia' },
  { id: 'travessias-concluidas', rotulo: 'Travessias concluídas', filtro: (r: RegistroAtividade) => r.categoria === 'jornada_concluida' && r.tipoJornada === 'travessia' },
  { id: 'retiros', rotulo: 'Retiros concluídos', filtro: (r: RegistroAtividade) => r.categoria === 'jornada_concluida' && r.tipoJornada === 'retiro' },
] as const;

export type IdIndicador = (typeof INDICADORES)[number]['id'];
export const ehIndicador = (v: string | null): v is IdIndicador => INDICADORES.some((i) => i.id === v);

export interface ResumoJornada365 {
  diasComAtividade: number;
  contagens: Record<IdIndicador, number>;
}

export function resumirJornada(registros: RegistroAtividade[], periodo: Periodo, agora: Date = new Date()): ResumoJornada365 {
  const inicio = inicioDoPeriodo(periodo, agora);
  const doPeriodo = registros.filter((r) => noPeriodo(r, inicio));
  const contagens = Object.fromEntries(INDICADORES.map((i) => [i.id, doPeriodo.filter(i.filtro).length])) as Record<IdIndicador, number>;
  return { diasComAtividade: new Set(doPeriodo.map((r) => dataCivil(new Date(r.em)))).size, contagens };
}

/** Tempo desde o ingresso em meses completos ou dias, sem confundir com dias de uso. */
export function tempoDeParticipacao(ingresso: DataISO, agora: Date = new Date()): string {
  const inicio = new Date(ingresso);
  let meses = (agora.getFullYear() - inicio.getFullYear()) * 12 + (agora.getMonth() - inicio.getMonth());
  if (agora.getDate() < inicio.getDate()) meses -= 1;
  if (meses >= 12) {
    const anos = Math.floor(meses / 12);
    const resto = meses % 12;
    const a = anos === 1 ? '1 ano' : `${anos} anos`;
    return resto ? `${a} e ${resto === 1 ? '1 mês' : `${resto} meses`}` : a;
  }
  if (meses >= 1) return meses === 1 ? '1 mês' : `${meses} meses`;
  const dias = Math.max(0, Math.floor((agora.getTime() - inicio.getTime()) / 86_400_000));
  return dias === 1 ? '1 dia' : `${dias} dias`;
}

/** Fração objetiva de um conteúdo: tempo ouvido, página ou parte lida. Null sem base de cálculo. */
export function fracaoDoConteudo(p: ProgressoConteudo, c: Pick<Conteudo, 'paginas'>): number | null {
  if (p.concluidoEm) return 1;
  if (p.duracaoSegundos > 0) return Math.min(1, p.posicaoSegundos / p.duracaoSegundos);
  if (p.paginaAtual && c.paginas) return Math.min(1, p.paginaAtual / c.paginas);
  if (typeof p.fracaoLeitura === 'number') return Math.min(1, p.fracaoLeitura);
  return null;
}
