/**
 * Motor de distribuição 365 (PROMPT 11; RN-04 e RN-16). Regras puras e determinísticas: a
 * mesma entrada dá a mesma saída, sem serviço externo de inteligência artificial. O processamento
 * diário, a tela Hoje e o simulador usam esta mesma função; só o simulador deixa de gravar.
 * Na Fase 2 a decisão acontece no servidor, com chave única por pessoa, data e espaço.
 */
import type {
  ConfiguracaoDistribuicao,
  Conteudo,
  ConteudoAvaliado,
  DataCivil,
  Distribuicao,
  EspacoDistribuicao,
  Id,
  ModoDistribuicao,
  MotivoExclusao,
  OrdemReutilizacao,
  RegraDistribuicao,
} from '@/types';
import { planoLibera } from './acessoInstitucional';
import { dataCivil } from './formatacao';

export const CONFIGURACAO_DISTRIBUICAO_PADRAO: ConfiguracaoDistribuicao = {
  versao: 1,
  modo: 'hibrido',
  ordem: 'mais_antigo',
  alertaDias: 14,
  horizonteDias: 30,
  alteradaEm: '2026-12-01T12:00:00.000Z',
  alteradaPor: 'Configuração inicial da demonstração',
  motivo: null,
};

export const ROTULO_MODO: Record<ModoDistribuicao, string> = {
  hibrido: 'Híbrido: calendário editorial e histórico de cada pessoa',
  calendario: 'Só o calendário editorial',
  historico: 'Só o histórico de cada pessoa',
};
export const ROTULO_ORDEM: Record<OrdemReutilizacao, string> = {
  mais_antigo: 'Do mais antigo ao mais novo',
  variado: 'Ordem própria de cada pessoa',
};
export const ROTULO_REGRA: Record<RegraDistribuicao, string> = {
  data_especifica: 'Data específica',
  calendario: 'Calendário editorial',
  sazonal: 'Período sazonal',
  atemporal: 'Acervo inédito',
  sem_inedito: 'Sem conteúdo elegível',
};
export const ROTULO_MOTIVO: Record<MotivoExclusao, string> = {
  nao_publicado: 'Não está publicado',
  publicacao_futura: 'Publicação ainda não chegou',
  vencido: 'Validade encerrada',
  indisponivel: 'Arquivo fora do ar',
  fora_do_espaco: 'Não está liberado para o áudio do dia',
  plano: 'Fora do plano da pessoa',
  ja_recebido: 'Já entregue a esta pessoa',
  outra_data: 'Vale só para outra data',
  fora_da_janela: 'Fora do período sazonal',
  nao_reutilizavel: 'Não reutilizável',
  sequencial: 'Segue a etapa da jornada',
  fora_do_modo: 'Fora do modo configurado',
  fora_do_filtro: 'Fora do filtro da simulação',
};

/** Passos da ordem de decisão (RN-04, ordem proposta) em cada modo. */
const PASSOS: Record<ModoDistribuicao, Array<Exclude<RegraDistribuicao, 'sem_inedito'>>> = {
  hibrido: ['data_especifica', 'calendario', 'sazonal', 'atemporal'],
  calendario: ['data_especifica', 'calendario'],
  historico: ['data_especifica', 'sazonal', 'atemporal'],
};

export interface EntradaMotor {
  assinanteId: Id;
  data: DataCivil;
  espaco: EspacoDistribuicao;
  /** Plano vigente; null sem assinatura; acesso institucional nas contas administrativas. */
  planoId: Id | null;
  conteudos: Conteudo[];
  /** Histórico de distribuição desta pessoa, em qualquer espaço e sob qualquer assinatura. */
  historico: Distribuicao[];
  calendario: Array<{ data: DataCivil; espaco: EspacoDistribuicao; conteudoId: Id }>;
  configuracao?: Pick<ConfiguracaoDistribuicao, 'modo' | 'ordem'>;
  /** Só no simulador: restringe a uma categoria e marca o restante como fora do filtro. */
  categoriaId?: Id | null;
}

export interface DecisaoMotor {
  conteudoId: Id | null;
  regra: RegraDistribuicao;
  /** Devolveu a distribuição que já existia para a mesma data (RN-04.9). */
  reaproveitada: boolean;
}

export interface DecisaoExplicada extends DecisaoMotor {
  avaliados: ConteudoAvaliado[];
}

/** Hash estável (FNV-1a de 32 bits) para a ordem própria de cada pessoa. */
function hash(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** No ar na data: publicado, ou programado com o horário de publicação já alcançado. */
const noArEm = (c: Conteudo, data: DataCivil) => c.statusEditorial === 'publicado' || (c.statusEditorial === 'programado' && !!c.publicarEm && dataCivil(new Date(c.publicarEm)) <= data);

export const chaveDistribuicao = (assinanteId: Id, data: DataCivil, espaco: EspacoDistribuicao) => `${assinanteId}:${data}:${espaco}`;

/** Avalia cada conteúdo para a pessoa e a data, sem escolher. */
export function avaliarConteudos(e: EntradaMotor): ConteudoAvaliado[] {
  const modo = e.configuracao?.modo ?? 'hibrido';
  const passos = PASSOS[modo];
  const recebidos = new Set(e.historico.flatMap((d) => (d.conteudoId ? [d.conteudoId] : [])));
  const programados = new Set(e.calendario.filter((p) => p.data === e.data && p.espaco === e.espaco).map((p) => p.conteudoId));
  return e.conteudos.map((c) => {
    const motivos: MotivoExclusao[] = [];
    if (!noArEm(c, e.data)) motivos.push('nao_publicado');
    if (c.dataPublicacao > e.data) motivos.push('publicacao_futura');
    if (c.validadeAte !== null && c.validadeAte < e.data) motivos.push('vencido');
    if (c.indisponivel) motivos.push('indisponivel');
    if (!c.espacos.includes(e.espaco)) motivos.push('fora_do_espaco');
    if (!planoLibera(c.planosAutorizados, e.planoId)) motivos.push('plano');
    // Vale a identidade do conteúdo: trocar capa, título ou arquivo não o torna inédito (seção 4).
    if (recebidos.has(c.id)) motivos.push('ja_recebido');
    if (e.categoriaId && c.categoriaId !== e.categoriaId && !c.categoriasSecundarias.includes(e.categoriaId)) motivos.push('fora_do_filtro');

    // Em que passo o conteúdo entraria, olhando só a classificação e o calendário.
    const candidatos: Array<Exclude<RegraDistribuicao, 'sem_inedito'>> = [];
    let motivoPasso: MotivoExclusao | null = null;
    const t = c.classificacaoTemporal;
    if (t === 'data_especifica') {
      if (c.dataEspecifica === e.data) candidatos.push('data_especifica');
      else motivoPasso = 'outra_data';
    }
    if (programados.has(c.id)) candidatos.push('calendario');
    if (t === 'sazonal') {
      if (c.janela && c.janela.inicio <= e.data && e.data <= c.janela.fim) candidatos.push('sazonal');
      else motivoPasso ??= 'fora_da_janela';
    }
    if (t === 'atemporal' || t === 'exclusivo') {
      if (c.reutilizavel) candidatos.push('atemporal');
      else motivoPasso ??= 'nao_reutilizavel';
    }
    if (t === 'sequencial') motivoPasso ??= 'sequencial';
    const passo = passos.find((p) => candidatos.includes(p)) ?? null;
    if (!passo) motivos.push(candidatos.length ? 'fora_do_modo' : (motivoPasso ?? 'fora_do_modo'));
    return { conteudoId: c.id, motivos, passo: motivos.length ? null : passo };
  });
}

/** Decide e explica. Idempotente: se já houve distribuição na data, devolve a mesma. */
export function decidirComExplicacao(e: EntradaMotor): DecisaoExplicada {
  const avaliados = avaliarConteudos(e);
  const existente = e.historico.find((d) => d.data === e.data && d.espaco === e.espaco);
  if (existente) return { conteudoId: existente.conteudoId, regra: existente.regra, reaproveitada: true, avaliados };

  const ordem = e.configuracao?.ordem ?? 'mais_antigo';
  const porId = new Map(e.conteudos.map((c) => [c.id, c]));
  const ordenar = (a: Conteudo, b: Conteudo) =>
    ordem === 'variado'
      ? hash(`${e.assinanteId}:${a.id}`) - hash(`${e.assinanteId}:${b.id}`) || a.id.localeCompare(b.id)
      : a.dataProducao.localeCompare(b.dataProducao) || a.id.localeCompare(b.id);
  for (const passo of PASSOS[e.configuracao?.modo ?? 'hibrido']) {
    const lista = avaliados.filter((a) => a.passo === passo).map((a) => porId.get(a.conteudoId) as Conteudo);
    // Data específica e calendário seguem a ordem do cadastro; sazonal e acervo, a ordem configurada.
    const escolhido = passo === 'sazonal' || passo === 'atemporal' ? [...lista].sort(ordenar)[0] : lista[0];
    if (escolhido) return { conteudoId: escolhido.id, regra: passo, reaproveitada: false, avaliados };
  }
  // Nada inédito: não repete automaticamente nem inventa conteúdo (RN-04.10).
  return { conteudoId: null, regra: 'sem_inedito', reaproveitada: false, avaliados };
}

export function decidirDistribuicao(e: EntradaMotor): DecisaoMotor {
  const { conteudoId, regra, reaproveitada } = decidirComExplicacao(e);
  return { conteudoId, regra, reaproveitada };
}

/**
 * Reserva inédita: conteúdos que a pessoa ainda pode receber na data, pela mesma avaliação do
 * motor. Uma projeção, não uma promessa: depende do que for publicado e do calendário.
 */
export function reservaInedita(e: Omit<EntradaMotor, 'calendario'> & { calendario?: EntradaMotor['calendario'] }): number {
  return avaliarConteudos({ calendario: [], ...e }).filter((a) => a.motivos.length === 0).length;
}

/** Situação de uma distribuição registrada, olhando o conteúdo como está agora. */
export type SituacaoDistribuicao = 'realizada' | 'sem_conteudo' | 'interrompida';
export const ROTULO_SITUACAO_DISTRIBUICAO: Record<SituacaoDistribuicao | 'pendente', string> = {
  realizada: 'Realizada',
  sem_conteudo: 'Sem conteúdo elegível',
  interrompida: 'Interrompida',
  pendente: 'Pendente',
};

/** Interrompida: a pessoa recebeu, mas o conteúdo saiu do ar depois (despublicado, arquivado ou arquivo indisponível). */
export function situacaoDaDistribuicao(d: Distribuicao, conteudos: ReadonlyMap<Id, Conteudo>): SituacaoDistribuicao {
  if (!d.conteudoId) return 'sem_conteudo';
  const c = conteudos.get(d.conteudoId);
  if (!c || c.indisponivel || c.statusEditorial === 'despublicado' || c.statusEditorial === 'arquivado') return 'interrompida';
  return 'realizada';
}

export function mediana(valores: number[]): number | null {
  if (!valores.length) return null;
  const v = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(v.length / 2);
  return v.length % 2 ? (v[meio] as number) : Math.floor(((v[meio - 1] as number) + (v[meio] as number)) / 2);
}
