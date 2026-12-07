/**
 * Engajamento autorizado (PROMPT 09, seção 26). Conta só início, retomada e conclusão de
 * conteúdos e jornadas. Não interpreta ausência de uso, não mede evolução espiritual ou
 * emocional e nunca lê diário, humor, gratidão ou anotações.
 *
 * Cada número é o tamanho da lista que o detalha (`listarAtividades`): mesma fonte.
 */
import type { Conteudo, DataISO, Id, Jornada, ParticipacaoJornada, ProgressoConteudo } from '@/types';
import { noPeriodo, type PeriodoCivil } from './periodos';

export interface EntradaEngajamento {
  assinanteId: Id;
  progresso: ProgressoConteudo[];
  participacoes: ParticipacaoJornada[];
}

export type TipoAtividade = 'acessados' | 'audios_iniciados' | 'audios_concluidos' | 'aulas_iniciadas' | 'aulas_concluidas' | 'jornadas_iniciadas' | 'jornadas_concluidas';

export const ATIVIDADES: Record<TipoAtividade, { titulo: string; definicao: string }> = {
  acessados: { titulo: 'Conteúdos acessados', definicao: 'Conteúdo iniciado, retomado ou concluído no período. Cada pessoa e conteúdo conta uma vez.' },
  audios_iniciados: { titulo: 'Áudios iniciados', definicao: 'Primeira reprodução de um áudio no período.' },
  audios_concluidos: { titulo: 'Áudios concluídos', definicao: 'Áudios ouvidos até o fim no período.' },
  aulas_iniciadas: { titulo: 'Aulas iniciadas', definicao: 'Aulas da Escola da Vida abertas pela primeira vez no período.' },
  aulas_concluidas: { titulo: 'Aulas concluídas', definicao: 'Aulas da Escola da Vida concluídas no período.' },
  jornadas_iniciadas: { titulo: 'Jornadas iniciadas', definicao: 'Séries, cursos, Travessias e retiros começados no período.' },
  jornadas_concluidas: { titulo: 'Jornadas concluídas', definicao: 'Séries, cursos, Travessias e retiros terminados no período.' },
};

export interface Atividade {
  assinanteId: Id;
  itemId: Id;
  titulo: string;
  em: DataISO;
}

const ESCOLA: Jornada['tipo'][] = ['serie', 'curso', 'treinamento'];

/** Conteúdos que são aulas da Escola da Vida: etapas de séries, cursos e treinamentos. */
export function idsDeAulas(jornadas: Jornada[]): Set<Id> {
  return new Set(jornadas.filter((j) => ESCOLA.includes(j.tipo)).flatMap((j) => j.etapas.flatMap((e) => e.conteudoIds)));
}

export function listarAtividades(entradas: EntradaEngajamento[], conteudos: Conteudo[], jornadas: Jornada[], tipo: TipoAtividade, periodo: PeriodoCivil): Atividade[] {
  const porId = new Map(conteudos.map((c) => [c.id, c]));
  const jornadaPorId = new Map(jornadas.map((j) => [j.id, j]));
  const aulas = idsDeAulas(jornadas);
  const resultado: Atividade[] = [];
  for (const e of entradas) {
    if (tipo === 'jornadas_iniciadas' || tipo === 'jornadas_concluidas') {
      for (const p of e.participacoes) {
        const j = jornadaPorId.get(p.jornadaId);
        const em = tipo === 'jornadas_iniciadas' ? p.iniciadaEm : p.concluidaEm;
        if (j && em && noPeriodo(em, periodo)) resultado.push({ assinanteId: e.assinanteId, itemId: j.id, titulo: j.titulo, em });
      }
      continue;
    }
    for (const p of e.progresso) {
      const c = porId.get(p.conteudoId);
      if (!c) continue;
      const ehAudio = c.tipoMidia === 'audio';
      const ehAula = aulas.has(c.id);
      let em: string | null = null;
      if (tipo === 'acessados') em = p.atualizadoEm;
      else if (tipo === 'audios_iniciados' && ehAudio) em = p.iniciadoEm;
      else if (tipo === 'audios_concluidos' && ehAudio) em = p.concluidoEm;
      else if (tipo === 'aulas_iniciadas' && ehAula) em = p.iniciadoEm;
      else if (tipo === 'aulas_concluidas' && ehAula) em = p.concluidoEm;
      if (em && noPeriodo(em, periodo)) resultado.push({ assinanteId: e.assinanteId, itemId: c.id, titulo: c.titulo, em });
    }
  }
  return resultado.sort((a, b) => b.em.localeCompare(a.em));
}

export interface ResumoEngajamento {
  contagens: Record<TipoAtividade, number>;
  /** Pessoas com ao menos um conteúdo acessado ou jornada iniciada ou concluída no período. */
  usuariosAtivos: number;
  maisConsumidos: Array<{ id: Id; titulo: string; pessoas: number }>;
  categorias: Array<{ categoriaId: Id; acessos: number }>;
}

export function resumirEngajamento(entradas: EntradaEngajamento[], conteudos: Conteudo[], jornadas: Jornada[], periodo: PeriodoCivil): ResumoEngajamento {
  const tipos = Object.keys(ATIVIDADES) as TipoAtividade[];
  const listas = Object.fromEntries(tipos.map((t) => [t, listarAtividades(entradas, conteudos, jornadas, t, periodo)])) as Record<TipoAtividade, Atividade[]>;
  const ativos = new Set([...listas.acessados, ...listas.jornadas_iniciadas, ...listas.jornadas_concluidas].map((a) => a.assinanteId));
  const pessoasPorConteudo = new Map<Id, { titulo: string; pessoas: Set<Id> }>();
  for (const a of listas.acessados) {
    const atual = pessoasPorConteudo.get(a.itemId) ?? { titulo: a.titulo, pessoas: new Set<Id>() };
    atual.pessoas.add(a.assinanteId);
    pessoasPorConteudo.set(a.itemId, atual);
  }
  const porId = new Map(conteudos.map((c) => [c.id, c]));
  const categorias = new Map<Id, number>();
  for (const a of listas.acessados) {
    const categoria = porId.get(a.itemId)?.categoriaId;
    if (categoria) categorias.set(categoria, (categorias.get(categoria) ?? 0) + 1);
  }
  return {
    contagens: Object.fromEntries(tipos.map((t) => [t, listas[t].length])) as Record<TipoAtividade, number>,
    usuariosAtivos: ativos.size,
    maisConsumidos: [...pessoasPorConteudo.entries()]
      .map(([id, v]) => ({ id, titulo: v.titulo, pessoas: v.pessoas.size }))
      .sort((a, b) => b.pessoas - a.pessoas || a.titulo.localeCompare(b.titulo, 'pt-BR'))
      .slice(0, 5),
    categorias: [...categorias.entries()].map(([categoriaId, acessos]) => ({ categoriaId, acessos })).sort((a, b) => b.acessos - a.acessos).slice(0, 5),
  };
}
