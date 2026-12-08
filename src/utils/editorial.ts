/**
 * Regras da gestão editorial (PROMPT 10): informações essenciais por tipo, estados e ações,
 * indicadores, necessidades de alimentação, alimentação por área, calendário e arquivos.
 * Funções puras sobre a base editorial: o que a central mostra é o que o aplicativo lê.
 */
import type { Acao, BaseEditorial, Categoria, Conteudo, DataCivil, EvangelhoDoDia, Id, Jornada, ModeloPlanner, ModuloConteudo, PerguntaDiario, StatusEditorial, TipoJornada, TipoMidia } from '@/types';
import { somarDias } from './datas';
import { dataCivil } from './formatacao';
import { visivelAoAssinante } from './publicacao';
import { formatarDataCivil } from './periodos';
import { normalizar } from './texto';

/* ---------- Texto ---------- */

// Caracteres de controle invisíveis (exceto tabulação e quebras de linha) são removidos do texto.
// eslint-disable-next-line no-control-regex
const CONTROLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Texto simples, sem marcação: remove tags, caracteres de controle e espaços sobrando.
 * A interface nunca interpreta HTML vindo do editorial; isto evita que código entre na base.
 */
export function textoLimpo(s: string): string {
  return s
    .replace(/\r\n?/g, '\n')
    .replace(/<[^>]*>?/g, '')
    .replace(CONTROLE, '')
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
export const linhaLimpa = (s: string) => textoLimpo(s).replace(/\s+/g, ' ');
/** Um parágrafo por linha preenchida. */
export const paragrafosDe = (s: string): string[] =>
  textoLimpo(s)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
export const textoDeParagrafos = (p: string[] | null | undefined) => (p ?? []).join('\n');
/** Lista separada por vírgulas ou linhas, sem repetições. */
export function termosDe(s: string): string[] {
  const vistos = new Set<string>();
  const lista: string[] = [];
  for (const t of linhaLimpaLista(s)) {
    const k = normalizar(t);
    if (!k || vistos.has(k)) continue;
    vistos.add(k);
    lista.push(t);
  }
  return lista;
}
const linhaLimpaLista = (s: string) => textoLimpo(s).split(/[,\n]/).map((t) => t.replace(/\s+/g, ' ').trim());
export const slugDe = (s: string) =>
  normalizar(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

/** Endereços aceitos nos canais oficiais de suporte. */
export function enderecoCanalValido(tipo: 'whatsapp' | 'email' | 'telefone', endereco: string): boolean {
  if (tipo === 'whatsapp') return /^https:\/\/wa\.me\/\d{10,15}$/.test(endereco);
  if (tipo === 'email') return /^mailto:[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(endereco);
  return /^tel:\+?\d{8,15}$/.test(endereco);
}

/* ---------- Informações essenciais ---------- */

/** O que falta para publicar, com o campo do formulário e um texto claro. */
export interface Falta {
  campo: string;
  texto: string;
}

const curto = (s: string | null | undefined, min: number) => linhaLimpa(s ?? '').length < min;
const ARQUIVO_DO_TIPO: Partial<Record<TipoMidia, { midia: 'audio' | 'video' | 'pdf'; texto: string }>> = {
  audio: { midia: 'audio', texto: 'Escolha o arquivo de áudio na biblioteca de mídias.' },
  video: { midia: 'video', texto: 'Escolha o arquivo de vídeo na biblioteca de mídias.' },
  pdf: { midia: 'pdf', texto: 'Escolha o arquivo PDF na biblioteca de mídias.' },
};
const atribuidoAoPadreAlex = (nome: string | undefined) => !!nome && normalizar(nome).includes('padre alex');

export function faltasDoConteudo(c: Conteudo, base: Pick<BaseEditorial, 'autores' | 'categorias' | 'midias'>): Falta[] {
  const f: Falta[] = [];
  if (curto(c.titulo, 3)) f.push({ campo: 'titulo', texto: 'Informe o título, com pelo menos 3 letras.' });
  if (curto(c.descricao, 10)) f.push({ campo: 'descricao', texto: 'Escreva uma descrição curta, com pelo menos 10 caracteres.' });
  const autor = base.autores.find((a) => a.id === c.autorId);
  if (!autor) f.push({ campo: 'autorId', texto: 'Escolha o autor.' });
  else if (c.demonstrativo && atribuidoAoPadreAlex(autor.nome)) f.push({ campo: 'autorId', texto: 'Material de demonstração não pode ser atribuído ao Padre Alex.' });
  if (!base.categorias.some((k) => k.id === c.categoriaId)) f.push({ campo: 'categoriaId', texto: 'Escolha a categoria principal.' });
  const arquivo = ARQUIVO_DO_TIPO[c.tipoMidia];
  if (arquivo) {
    const m = c.midiaId ? base.midias.find((x) => x.id === c.midiaId) : undefined;
    if (!m || m.status === 'removido' || m.tipo !== arquivo.midia) f.push({ campo: 'midiaId', texto: arquivo.texto });
  }
  if (c.tipoMidia === 'video' && c.legendas.length === 0) f.push({ campo: 'legenda', texto: 'Inclua a legenda do vídeo. Ela é necessária para quem não ouve o áudio.' });
  if (c.tipoMidia === 'texto' && !(c.texto ?? []).length) f.push({ campo: 'texto', texto: 'Escreva o texto do conteúdo.' });
  if (c.tipoMidia === 'exercicio' && !(c.roteiro ?? []).length && !(c.checklist ?? []).length && !(c.texto ?? []).length) f.push({ campo: 'texto', texto: 'Inclua o texto, as etapas ou os itens do exercício.' });
  if (c.classificacaoTemporal === 'data_especifica' && !c.dataEspecifica) f.push({ campo: 'dataEspecifica', texto: 'Informe a data a que o conteúdo se refere.' });
  if (c.classificacaoTemporal === 'sazonal' && (!c.janela || c.janela.inicio > c.janela.fim)) f.push({ campo: 'janela', texto: 'Informe o período da sazonalidade, com início antes do fim.' });
  if (c.espacos.includes('audio_do_dia') && c.tipoMidia !== 'audio') f.push({ campo: 'espacos', texto: 'Só conteúdos em áudio podem entrar no áudio do dia.' });
  return f;
}

export function faltasDaJornada(j: Jornada, base: Pick<BaseEditorial, 'autores' | 'conteudos'>): Falta[] {
  const f: Falta[] = [];
  if (curto(j.titulo, 3)) f.push({ campo: 'titulo', texto: 'Informe o nome, com pelo menos 3 letras.' });
  if (curto(j.descricao, 10)) f.push({ campo: 'descricao', texto: 'Escreva uma descrição curta, com pelo menos 10 caracteres.' });
  if (curto(j.finalidade, 10)) f.push({ campo: 'finalidade', texto: 'Escreva o objetivo, com pelo menos 10 caracteres.' });
  const autor = base.autores.find((a) => a.id === j.autorId);
  if (!autor) f.push({ campo: 'autorId', texto: 'Escolha o autor.' });
  else if (j.demonstrativo && atribuidoAoPadreAlex(autor.nome)) f.push({ campo: 'autorId', texto: 'Material de demonstração não pode ser atribuído ao Padre Alex.' });
  if (j.etapas.length === 0) f.push({ campo: 'etapas', texto: `Inclua pelo menos ${j.tipo === 'serie' || j.tipo === 'curso' || j.tipo === 'treinamento' ? 'uma aula' : 'uma etapa'}.` });
  if (j.liberacao.modo === 'calendario_coletivo' && !j.liberacao.inicioColetivo) f.push({ campo: 'liberacao', texto: 'Informe o dia em que a primeira etapa abre para todos.' });
  const existentes = new Set(base.conteudos.map((c) => c.id));
  const modulos = new Set(j.modulos.map((m) => m.id));
  for (const e of j.etapas) {
    const nome = `${nomeEtapa(j.tipo)} ${e.numero}`;
    if (curto(e.titulo, 3)) f.push({ campo: `etapa-${e.id}`, texto: `${nome}: informe o título.` });
    if (e.conteudoIds.length === 0 && !(e.texto ?? []).length) f.push({ campo: `etapa-${e.id}`, texto: `${nome}: inclua um conteúdo ou um texto.` });
    if (e.conteudoIds.some((id) => !existentes.has(id))) f.push({ campo: `etapa-${e.id}`, texto: `${nome}: um conteúdo vinculado não existe mais.` });
    if (j.liberacao.modo === 'datas' && !e.liberaEm) f.push({ campo: `etapa-${e.id}`, texto: `${nome}: informe a data em que abre.` });
    if (e.moduloId && !modulos.has(e.moduloId)) f.push({ campo: `etapa-${e.id}`, texto: `${nome}: o módulo escolhido não existe mais.` });
  }
  return f;
}

export const nomeEtapa = (tipo: TipoJornada) => (tipo === 'serie' || tipo === 'curso' || tipo === 'treinamento' ? 'Aula' : 'Etapa');

export function faltasDaPergunta(p: PerguntaDiario, base: Pick<BaseEditorial, 'categoriasPergunta' | 'jornadas'>): Falta[] {
  const f: Falta[] = [];
  if (curto(p.texto, 10)) f.push({ campo: 'texto', texto: 'Escreva a pergunta, com pelo menos 10 caracteres.' });
  if (!base.categoriasPergunta.some((c) => c.id === p.categoriaId)) f.push({ campo: 'categoriaId', texto: 'Escolha a categoria da pergunta.' });
  if (p.modo === 'data_especifica' && !p.dataReferencia) f.push({ campo: 'dataReferencia', texto: 'Informe o dia da pergunta.' });
  if (p.modo === 'tematica' && (!p.janela || curto(p.janela.nome, 3) || p.janela.inicio > p.janela.fim)) f.push({ campo: 'janela', texto: 'Informe o nome e o período do tema, com início antes do fim.' });
  if (p.modo === 'jornada' && !base.jornadas.some((j) => j.id === p.jornadaId)) f.push({ campo: 'jornadaId', texto: 'Escolha a jornada ou série da pergunta.' });
  return f;
}

export function faltasDoModelo(m: ModeloPlanner): Falta[] {
  const f: Falta[] = [];
  if (curto(m.titulo, 3)) f.push({ campo: 'titulo', texto: 'Informe o título, com pelo menos 3 letras.' });
  if (curto(m.descricao, 10)) f.push({ campo: 'descricao', texto: 'Escreva uma descrição curta, com pelo menos 10 caracteres.' });
  if (m.itens.filter((i) => linhaLimpa(i)).length === 0) f.push({ campo: 'itens', texto: 'Inclua pelo menos um item.' });
  return f;
}

/**
 * O Evangelho pertence a uma data. O áudio associado precisa ser da mesma data
 * (`data_especifica`): conteúdo atemporal nunca é apresentado como Evangelho do dia.
 */
export function faltasDoEvangelho(e: EvangelhoDoDia, base: Pick<BaseEditorial, 'conteudos' | 'autores'>): Falta[] {
  const f: Falta[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.data)) f.push({ campo: 'data', texto: 'Informe a data do Evangelho.' });
  if (curto(e.referencia, 3)) f.push({ campo: 'referencia', texto: 'Informe a referência bíblica, por exemplo Mt 5,1-12.' });
  if ((e.texto ?? []).length && (curto(e.fonte, 3) || curto(e.traducao, 3))) f.push({ campo: 'fonte', texto: 'Com o texto bíblico, informe a fonte e a tradução autorizadas.' });
  if (e.reflexao && !base.autores.some((a) => a.id === e.reflexao?.autorId)) f.push({ campo: 'reflexao', texto: 'Escolha o autor da reflexão.' });
  if (e.audioConteudoId) {
    const c = base.conteudos.find((x) => x.id === e.audioConteudoId);
    if (!c || c.tipoMidia !== 'audio') f.push({ campo: 'audioConteudoId', texto: 'Escolha um conteúdo em áudio.' });
    else if (c.classificacaoTemporal !== 'data_especifica' || c.dataEspecifica !== e.data) f.push({ campo: 'audioConteudoId', texto: 'O áudio do Evangelho precisa ser um conteúdo desta mesma data. Conteúdo atemporal não pode ser apresentado como Evangelho do dia.' });
  }
  return f;
}

/* ---------- Estados e ações ---------- */

export const ROTULO_STATUS: Record<StatusEditorial, string> = {
  rascunho: 'Rascunho',
  incompleto: 'Incompleto',
  aguardando_publicacao: 'Aguardando publicação',
  programado: 'Programado',
  publicado: 'Publicado',
  despublicado: 'Despublicado',
  arquivado: 'Arquivado',
};
export const TOM_STATUS: Record<StatusEditorial, 'sucesso' | 'atencao' | 'erro' | 'informacao' | 'neutro'> = {
  rascunho: 'neutro',
  incompleto: 'atencao',
  aguardando_publicacao: 'informacao',
  programado: 'informacao',
  publicado: 'sucesso',
  despublicado: 'neutro',
  arquivado: 'neutro',
};

export type AcaoEditorial = 'aprovar' | 'devolver' | 'publicar' | 'programar' | 'despublicar' | 'arquivar' | 'restaurar';
/** Permissão exigida por ação (PROMPT 10, seção 22). */
export const PERMISSAO_DA_ACAO: Record<AcaoEditorial, Acao> = {
  aprovar: 'aprovar',
  devolver: 'aprovar',
  publicar: 'publicar',
  programar: 'agendar',
  despublicar: 'despublicar',
  arquivar: 'arquivar',
  restaurar: 'arquivar',
};
export const ROTULO_ACAO: Record<AcaoEditorial, string> = {
  aprovar: 'Aprovar para publicação',
  devolver: 'Devolver para ajustes',
  publicar: 'Publicar agora',
  programar: 'Programar publicação',
  despublicar: 'Despublicar',
  arquivar: 'Arquivar',
  restaurar: 'Restaurar',
};

export const noAr = (s: StatusEditorial) => s === 'publicado' || s === 'programado';
/** Aprovado alguma vez: pronto para entrar no ar sem nova aprovação. */
const aprovado = (s: StatusEditorial) => s === 'aguardando_publicacao' || s === 'despublicado' || noAr(s);

/**
 * Estado depois de salvar. Rascunho incompleto vira `incompleto`; mudar um item aprovado o
 * devolve para revisão. Item no ar só é salvo completo (quem quiser ajustar com calma despublica).
 */
export function statusAoSalvar(atual: StatusEditorial | null, faltas: number): StatusEditorial | 'bloqueado' {
  if (atual === 'arquivado') return 'bloqueado';
  if (atual && noAr(atual)) return faltas ? 'bloqueado' : atual;
  if (atual === 'despublicado') return faltas ? 'incompleto' : 'despublicado';
  return faltas ? 'incompleto' : 'rascunho';
}

/**
 * Ações possíveis agora, conforme o estado, o que falta e as permissões. Publicar ou programar
 * um rascunho exige também aprovar: quem só publica entra no ar com o que outra pessoa aprovou.
 */
export function acoesPossiveis(status: StatusEditorial, faltas: number, pode: (a: Acao) => boolean): AcaoEditorial[] {
  const lista: AcaoEditorial[] = [];
  const completo = faltas === 0;
  const liberadoParaIrAoAr = aprovado(status) || (status === 'rascunho' && pode('aprovar'));
  if (status === 'rascunho' && completo) lista.push('aprovar');
  if (status === 'aguardando_publicacao') lista.push('devolver');
  if (completo && liberadoParaIrAoAr && status !== 'publicado') lista.push('publicar');
  if (completo && liberadoParaIrAoAr && status !== 'publicado') lista.push('programar');
  if (noAr(status)) lista.push('despublicar');
  if (status !== 'arquivado') lista.push('arquivar');
  else lista.push('restaurar');
  return lista.filter((a) => pode(PERMISSAO_DA_ACAO[a]));
}

/** Novo estado e data de publicação depois da ação. `quando` é obrigatório para programar. */
export function aplicarAcao(item: { statusEditorial: StatusEditorial; publicarEm: string | null }, acao: AcaoEditorial, faltas: number, { quando, agora = new Date() }: { quando?: string | null; agora?: Date } = {}): { statusEditorial: StatusEditorial; publicarEm: string | null } {
  const s = item.statusEditorial;
  const possiveis = acoesPossiveis(s, faltas, () => true);
  if (!possiveis.includes(acao)) throw new Error(`acao_indisponivel:${acao}:${s}`);
  switch (acao) {
    case 'aprovar':
      return { statusEditorial: 'aguardando_publicacao', publicarEm: null };
    case 'devolver':
      return { statusEditorial: 'rascunho', publicarEm: null };
    case 'publicar':
      return { statusEditorial: 'publicado', publicarEm: null };
    case 'programar': {
      if (!quando || Number.isNaN(Date.parse(quando)) || Date.parse(quando) <= agora.getTime()) throw new Error('data_programacao');
      return { statusEditorial: 'programado', publicarEm: new Date(quando).toISOString() };
    }
    case 'despublicar':
      return { statusEditorial: 'despublicado', publicarEm: null };
    case 'arquivar':
      return { statusEditorial: 'arquivado', publicarEm: null };
    case 'restaurar':
      return { statusEditorial: faltas ? 'incompleto' : 'rascunho', publicarEm: null };
  }
}

/** Situação para quem administra: programado com data alcançada já está no ar. */
export function situacaoEditorial(item: { statusEditorial: StatusEditorial; publicarEm: string | null }, agora: Date = new Date()): StatusEditorial {
  return item.statusEditorial === 'programado' && visivelAoAssinante(item, agora) ? 'publicado' : item.statusEditorial;
}

/** Data e hora (America/Recife) digitadas no formulário viram instante ISO. */
export const instanteDeRecife = (data: DataCivil, hora: string) => new Date(`${data}T${hora || '00:00'}:00-03:00`).toISOString();
/** Data civil em Recife de um instante. */
export const dataEmRecife = (iso: string) => dataCivil(new Date(iso));

/* ---------- Classificação para a central ---------- */

export type TipoEditorial = 'audio' | 'video' | 'texto' | 'ebook' | 'material' | 'exercicio' | 'ferramenta';
export const ROTULO_TIPO: Record<TipoEditorial, string> = {
  audio: 'Áudio',
  video: 'Vídeo',
  texto: 'Leitura e reflexão',
  ebook: 'E-book',
  material: 'Material complementar',
  exercicio: 'Exercício',
  ferramenta: 'Ferramenta prática',
};

/** Ids usados como material complementar por algum conteúdo, aula ou jornada. */
export function idsDeMateriais(base: Pick<BaseEditorial, 'conteudos' | 'jornadas' | 'perguntas'>): Set<Id> {
  const ids = new Set<Id>();
  for (const c of base.conteudos) for (const m of c.materiais) ids.add(m);
  for (const j of base.jornadas) {
    for (const m of j.materiais) ids.add(m);
    for (const e of j.etapas) for (const m of e.materiais) ids.add(m);
  }
  for (const p of base.perguntas) for (const m of p.materiais) ids.add(m);
  return ids;
}

export function tipoEditorial(c: Conteudo, materiais: Set<Id>): TipoEditorial {
  if (c.bibliotecas.includes('ebooks')) return 'ebook';
  if (c.tipoMidia === 'pdf') return materiais.has(c.id) ? 'material' : 'ebook';
  if (c.bibliotecas.includes('ferramentas') || c.checklist) return 'ferramenta';
  if (c.tipoMidia === 'exercicio') return 'exercicio';
  return c.tipoMidia === 'audio' ? 'audio' : c.tipoMidia === 'video' ? 'video' : 'texto';
}

const COLECOES_ESCOLA: TipoJornada[] = ['serie', 'curso', 'treinamento'];
export const ehDaEscola = (j: Pick<Jornada, 'tipo'>) => COLECOES_ESCOLA.includes(j.tipo);

/* ---------- Indicadores ---------- */

export interface IndicadoresEditoriais {
  cadastrados: number;
  porStatus: Record<StatusEditorial, number>;
  incompletos: number;
  audios: number;
  videos: number;
  ebooks: number;
  aulas: number;
  jornadas: number;
  perguntas: number;
  materiais: number;
  datasSemProgramacao: DataCivil[];
  categoriasVazias: Categoria[];
}

export const HORIZONTE_DIAS = 30;
const vazioPorStatus = (): Record<StatusEditorial, number> => ({ rascunho: 0, incompleto: 0, aguardando_publicacao: 0, programado: 0, publicado: 0, despublicado: 0, arquivado: 0 });

/** Contagens tiradas da mesma base e dos mesmos filtros da lista: clicar mostra os mesmos itens. */
export function calcularIndicadores(base: BaseEditorial, agora: Date = new Date()): IndicadoresEditoriais {
  const materiais = idsDeMateriais(base);
  const porStatus = vazioPorStatus();
  for (const c of base.conteudos) porStatus[situacaoEditorial(c, agora)]++;
  const visiveis = base.conteudos.filter((c) => visivelAoAssinante(c, agora));
  const tipos = visiveis.map((c) => tipoEditorial(c, materiais));
  const jornadasVisiveis = base.jornadas.filter((j) => visivelAoAssinante(j, agora));
  return {
    cadastrados: base.conteudos.length,
    porStatus,
    incompletos: base.conteudos.filter((c) => c.statusEditorial !== 'arquivado' && faltasDoConteudo(c, base).length > 0).length,
    audios: tipos.filter((t) => t === 'audio').length,
    videos: tipos.filter((t) => t === 'video').length,
    ebooks: tipos.filter((t) => t === 'ebook').length,
    aulas: jornadasVisiveis.filter(ehDaEscola).reduce((n, j) => n + j.etapas.length, 0),
    jornadas: jornadasVisiveis.filter((j) => !ehDaEscola(j)).length,
    perguntas: base.perguntas.filter((p) => visivelAoAssinante(p, agora)).length,
    materiais: visiveis.filter((c) => materiais.has(c.id)).length,
    datasSemProgramacao: datasSemProgramacao(base, dataCivil(agora)),
    categoriasVazias: categoriasVazias(base, agora),
  };
}

/** Próximos dias sem Evangelho cadastrado ou sem pergunta do diário programada no calendário. */
export function datasSemProgramacao(base: Pick<BaseEditorial, 'evangelhos' | 'programacaoPerguntas'>, hoje: DataCivil, dias = HORIZONTE_DIAS): DataCivil[] {
  const evangelhos = new Set(base.evangelhos.map((e) => e.data));
  const perguntas = new Set(base.programacaoPerguntas.map((p) => p.data));
  return Array.from({ length: dias }, (_, i) => somarDias(hoje, i)).filter((d) => !evangelhos.has(d) || !perguntas.has(d));
}

/** Categoria ativa sem conteúdo nem coleção visível ao assinante (subcategorias contam para a mãe). */
export function categoriasVazias(base: Pick<BaseEditorial, 'categorias' | 'conteudos' | 'jornadas'>, agora: Date = new Date()): Categoria[] {
  const usadas = new Set<Id>();
  for (const c of base.conteudos) if (visivelAoAssinante(c, agora)) [c.categoriaId, ...c.categoriasSecundarias].forEach((id) => usadas.add(id));
  for (const j of base.jornadas) if (j.categoriaId && visivelAoAssinante(j, agora)) usadas.add(j.categoriaId);
  const comFilhaUsada = new Set(base.categorias.filter((c) => c.paiId && usadas.has(c.id)).map((c) => c.paiId as Id));
  return base.categorias.filter((c) => c.ativa && !c.arquivada && !usadas.has(c.id) && !comFilhaUsada.has(c.id));
}

/* ---------- Vínculos ---------- */

export interface Vinculo {
  tipo: 'conteudo' | 'jornada' | 'etapa' | 'evangelho' | 'pergunta' | 'categoria' | 'vitrine' | 'calendario';
  id: Id;
  titulo: string;
  destino: string;
  /** No ar ou a caminho: impede a exclusão. */
  ativo: boolean;
}

/** Onde uma mídia é usada: conteúdos (arquivo, capa, legenda). */
export function vinculosDaMidia(midiaId: Id, base: Pick<BaseEditorial, 'conteudos' | 'midias'> & { jornadas?: Jornada[] }): Vinculo[] {
  const midia = base.midias.find((m) => m.id === midiaId);
  return base.conteudos
    .filter((c) => c.midiaId === midiaId || c.capaMidiaId === midiaId || c.legendas.some((l) => l.midiaId === midiaId) || (!!midia?.url && c.capaUrl === midia.url))
    .map((c): Vinculo => ({ tipo: 'conteudo', id: c.id, titulo: c.titulo, destino: `/admin/conteudos/${c.id}`, ativo: c.statusEditorial !== 'arquivado' }))
    .concat(
      (base.jornadas ?? [])
        .filter((j) => j.capaMidiaId === midiaId || (!!midia?.url && j.capaUrl === midia.url))
        .map((j): Vinculo => ({ tipo: 'jornada', id: j.id, titulo: j.titulo, destino: `/admin/jornadas/${j.id}`, ativo: j.statusEditorial !== 'arquivado' })),
    );
}

/** Onde um conteúdo aparece além da própria área: coleções, materiais, Evangelho, vitrine, calendário. */
export function vinculosDoConteudo(id: Id, base: BaseEditorial): Vinculo[] {
  const v: Vinculo[] = [];
  for (const j of base.jornadas)
    for (const e of j.etapas)
      if (e.conteudoIds.includes(id) || e.materiais.includes(id)) v.push({ tipo: 'etapa', id: e.id, titulo: `${j.titulo}: ${e.titulo}`, destino: `/admin/jornadas/${j.id}`, ativo: j.statusEditorial !== 'arquivado' });
  for (const j of base.jornadas) if (j.materiais.includes(id)) v.push({ tipo: 'jornada', id: j.id, titulo: j.titulo, destino: `/admin/jornadas/${j.id}`, ativo: j.statusEditorial !== 'arquivado' });
  for (const c of base.conteudos) if (c.materiais.includes(id)) v.push({ tipo: 'conteudo', id: c.id, titulo: c.titulo, destino: `/admin/conteudos/${c.id}`, ativo: c.statusEditorial !== 'arquivado' });
  for (const e of base.evangelhos) if (e.audioConteudoId === id) v.push({ tipo: 'evangelho', id: e.data, titulo: `Evangelho de ${e.data}`, destino: `/admin/evangelho?data=${e.data}`, ativo: true });
  const { destaques, recomendados, novidades } = base.vitrine;
  if ([...destaques, ...recomendados, ...novidades].some((r) => r.tipo === 'conteudo' && r.id === id)) v.push({ tipo: 'vitrine', id: 'vitrine', titulo: 'Vitrine do Explorar', destino: '/admin/explorar', ativo: true });
  for (const p of base.calendarioAudio) if (p.conteudoId === id) v.push({ tipo: 'calendario', id: p.data, titulo: `Áudio do dia em ${formatarDataCivil(p.data)}`, destino: `/admin/conteudos/audios-diarios`, ativo: true });
  return v;
}

/** Registros que usam a categoria: conteúdos (principal ou secundária), coleções, subcategorias. */
export function vinculosDaCategoria(id: Id, base: Pick<BaseEditorial, 'categorias' | 'conteudos' | 'jornadas'>): Vinculo[] {
  return [
    ...base.categorias.filter((c) => c.paiId === id).map((c) => ({ tipo: 'categoria' as const, id: c.id, titulo: `Subcategoria ${c.nome}`, destino: `/admin/categorias?modulo=${c.modulo}`, ativo: !c.arquivada })),
    ...base.conteudos.filter((c) => c.categoriaId === id || c.categoriasSecundarias.includes(id)).map((c) => ({ tipo: 'conteudo' as const, id: c.id, titulo: c.titulo, destino: `/admin/conteudos/${c.id}`, ativo: c.statusEditorial !== 'arquivado' })),
    ...base.jornadas.filter((j) => j.categoriaId === id).map((j) => ({ tipo: 'jornada' as const, id: j.id, titulo: j.titulo, destino: `/admin/jornadas/${j.id}`, ativo: j.statusEditorial !== 'arquivado' })),
  ];
}

export function vinculosDoAutor(id: Id, base: Pick<BaseEditorial, 'conteudos' | 'jornadas' | 'evangelhos' | 'perguntas'>): Vinculo[] {
  return [
    ...base.conteudos.filter((c) => c.autorId === id).map((c) => ({ tipo: 'conteudo' as const, id: c.id, titulo: c.titulo, destino: `/admin/conteudos/${c.id}`, ativo: c.statusEditorial !== 'arquivado' })),
    ...base.jornadas.filter((j) => j.autorId === id || j.apresentadorId === id).map((j) => ({ tipo: 'jornada' as const, id: j.id, titulo: j.titulo, destino: `/admin/jornadas/${j.id}`, ativo: j.statusEditorial !== 'arquivado' })),
    ...base.evangelhos.filter((e) => e.reflexao?.autorId === id).map((e) => ({ tipo: 'evangelho' as const, id: e.data, titulo: `Reflexão do Evangelho de ${e.data}`, destino: `/admin/evangelho?data=${e.data}`, ativo: true })),
    ...base.perguntas.filter((p) => p.autorId === id).map((p) => ({ tipo: 'pergunta' as const, id: p.id, titulo: p.texto, destino: `/admin/diario/perguntas/${p.id}`, ativo: p.statusEditorial !== 'arquivado' })),
  ];
}

/* ---------- Necessidades de alimentação ---------- */

export type AreaApp = 'hoje' | 'espiritualidade' | 'mente' | 'pausa' | 'escola' | 'travessias' | 'explorar' | 'diario' | 'planner' | 'ajuda';
export type TipoNecessidade =
  | 'sem_evangelho'
  | 'sem_pergunta'
  | 'poucos_audios'
  | 'categoria_vazia'
  | 'aula_sem_material'
  | 'jornada_incompleta'
  | 'ebook_sem_arquivo'
  | 'sem_essenciais'
  | 'midia_indisponivel'
  | 'conflito';

export const ROTULO_NECESSIDADE: Record<TipoNecessidade, string> = {
  sem_evangelho: 'Datas sem Evangelho',
  sem_pergunta: 'Datas sem pergunta do diário',
  poucos_audios: 'Poucos áudios para o áudio do dia',
  categoria_vazia: 'Categorias vazias',
  aula_sem_material: 'Aulas sem conteúdo',
  jornada_incompleta: 'Jornadas e séries incompletas',
  ebook_sem_arquivo: 'E-books sem arquivo',
  sem_essenciais: 'Conteúdos sem informações essenciais',
  midia_indisponivel: 'Publicações com mídia indisponível',
  conflito: 'Programações conflitantes',
};

export interface Necessidade {
  id: string;
  tipo: TipoNecessidade;
  gravidade: 'erro' | 'atencao' | 'informacao';
  area: AreaApp;
  titulo: string;
  detalhe: string;
  /** Registro a abrir para corrigir. */
  destino: string;
  textoDestino: string;
}

export const ROTULO_GRAVIDADE: Record<Necessidade['gravidade'], string> = { erro: 'Impede o uso', atencao: 'Precisa de atenção', informacao: 'Para acompanhar' };

/** Abaixo disto, a reserva de inéditos cobre menos de um mês para quem começa hoje (RN-04). */
export const MINIMO_AUDIOS_DO_DIA = 30;

const AREA_DO_MODULO: Record<ModuloConteudo, AreaApp> = { espiritualidade: 'espiritualidade', mente: 'mente', pausa: 'pausa', escola: 'escola', explorar: 'explorar' };
export const areaDaJornada = (j: Pick<Jornada, 'tipo' | 'modulo'>): AreaApp => (ehDaEscola(j) ? 'escola' : j.tipo === 'travessia' || j.tipo === 'retiro' ? 'travessias' : AREA_DO_MODULO[j.modulo]);
export function areaDoConteudo(c: Conteudo, categorias: Map<Id, Categoria>): AreaApp {
  if (c.espacos.includes('audio_do_dia')) return 'hoje';
  const m = categorias.get(c.categoriaId)?.modulo;
  return m ? AREA_DO_MODULO[m] : 'explorar';
}

/** Áudios que o motor pode usar no áudio do dia: visíveis, em áudio, com arquivo e no espaço. */
export function audiosDoDiaElegiveis(base: Pick<BaseEditorial, 'conteudos' | 'midias'>, agora: Date = new Date()): Conteudo[] {
  const midias = new Map(base.midias.map((m) => [m.id, m]));
  return base.conteudos.filter((c) => c.espacos.includes('audio_do_dia') && c.tipoMidia === 'audio' && visivelAoAssinante(c, agora) && !c.indisponivel && midiaDisponivel(c, midias));
}

const midiaDisponivel = (c: Conteudo, midias: Map<Id, BaseEditorial['midias'][number]>) => {
  if (!c.midiaId) return c.tipoMidia === 'texto' || c.tipoMidia === 'exercicio';
  const m = midias.get(c.midiaId);
  return !!m && m.status !== 'removido' && !!c.arquivoUrl;
};

/** Perguntas que podem valer numa data, sem considerar o histórico de cada pessoa. */
function haPerguntaPara(data: DataCivil, base: Pick<BaseEditorial, 'perguntas' | 'programacaoPerguntas'>, agora: Date): boolean {
  const publicadas = base.perguntas.filter((p) => visivelAoAssinante(p, agora));
  const ids = new Set(publicadas.map((p) => p.id));
  if (base.programacaoPerguntas.some((p) => p.data === data && ids.has(p.perguntaId))) return true;
  return publicadas.some((p) => (p.modo === 'data_especifica' && p.dataReferencia === data) || (p.modo === 'tematica' && !!p.janela && p.janela.inicio <= data && data <= p.janela.fim) || p.modo === 'atemporal');
}

/**
 * Pendências calculadas da base, cada uma com o registro a abrir. Nada genérico: se não há
 * registro para corrigir, não há alerta.
 */
export function calcularNecessidades(base: BaseEditorial, agora: Date = new Date(), dias = HORIZONTE_DIAS): Necessidade[] {
  const hoje = dataCivil(agora);
  const lista: Necessidade[] = [];
  const categorias = new Map(base.categorias.map((c) => [c.id, c]));
  const midias = new Map(base.midias.map((m) => [m.id, m]));
  const conteudos = new Map(base.conteudos.map((c) => [c.id, c]));
  const datas = Array.from({ length: dias }, (_, i) => somarDias(hoje, i));
  const evangelhos = new Set(base.evangelhos.map((e) => e.data));

  for (const d of datas) {
    if (!evangelhos.has(d)) lista.push({ id: `sem_evangelho:${d}`, tipo: 'sem_evangelho', gravidade: 'atencao', area: 'espiritualidade', titulo: `Sem Evangelho em ${formatarDataCivil(d)}`, detalhe: 'Neste dia o aplicativo não terá o Evangelho do dia.', destino: `/admin/evangelho?data=${d}`, textoDestino: 'Cadastrar Evangelho' });
    if (!haPerguntaPara(d, base, agora)) lista.push({ id: `sem_pergunta:${d}`, tipo: 'sem_pergunta', gravidade: 'erro', area: 'diario', titulo: `Sem pergunta do diário em ${formatarDataCivil(d)}`, detalhe: 'Nenhuma pergunta publicada vale para este dia.', destino: `/admin/diario/perguntas?programar=${d}`, textoDestino: 'Programar pergunta' });
  }

  const elegiveis = audiosDoDiaElegiveis(base, agora).length;
  if (elegiveis < MINIMO_AUDIOS_DO_DIA)
    lista.push({
      id: 'poucos_audios',
      tipo: 'poucos_audios',
      gravidade: elegiveis === 0 ? 'erro' : 'atencao',
      area: 'hoje',
      titulo: `${elegiveis} ${elegiveis === 1 ? 'áudio disponível' : 'áudios disponíveis'} para o áudio do dia`,
      detalhe: `Cada pessoa recebe um áudio inédito por dia. Com menos de ${MINIMO_AUDIOS_DO_DIA}, a reserva cobre menos de um mês para quem começa hoje.`,
      destino: '/admin/conteudos/audios-diarios',
      textoDestino: 'Ver áudios diários',
    });

  for (const c of categoriasVazias(base, agora))
    lista.push({ id: `categoria_vazia:${c.id}`, tipo: 'categoria_vazia', gravidade: 'informacao', area: AREA_DO_MODULO[c.modulo], titulo: `Categoria sem conteúdo: ${c.nome}`, detalhe: 'A categoria aparece para o assinante, mas ainda não tem nada publicado.', destino: `/admin/categorias?modulo=${c.modulo}&categoria=${c.id}`, textoDestino: 'Abrir categoria' });

  for (const j of base.jornadas) {
    if (j.statusEditorial === 'arquivado') continue;
    const faltas = faltasDaJornada(j, base);
    const area = areaDaJornada(j);
    if (ehDaEscola(j))
      for (const e of j.etapas)
        if (e.conteudoIds.length === 0 && !(e.texto ?? []).length)
          lista.push({ id: `aula_sem_material:${e.id}`, tipo: 'aula_sem_material', gravidade: noAr(j.statusEditorial) ? 'erro' : 'atencao', area, titulo: `Aula sem conteúdo: ${e.titulo || `Aula ${e.numero}`}`, detalhe: `${j.titulo}. Inclua um vídeo, um áudio ou um texto.`, destino: `/admin/jornadas/${j.id}?etapa=${e.id}`, textoDestino: 'Abrir aula' });
    if (faltas.length) lista.push({ id: `jornada_incompleta:${j.id}`, tipo: 'jornada_incompleta', gravidade: noAr(j.statusEditorial) ? 'erro' : 'atencao', area, titulo: `${j.titulo || 'Sem título'}`, detalhe: faltas.map((f) => f.texto).join(' '), destino: `/admin/jornadas/${j.id}`, textoDestino: 'Completar' });
  }

  const materiais = idsDeMateriais(base);
  for (const c of base.conteudos) {
    if (c.statusEditorial === 'arquivado') continue;
    const area = areaDoConteudo(c, categorias);
    const faltas = faltasDoConteudo(c, base);
    const tipo = tipoEditorial(c, materiais);
    const semArquivo = faltas.some((f) => f.campo === 'midiaId');
    if (tipo === 'ebook' && semArquivo) lista.push({ id: `ebook_sem_arquivo:${c.id}`, tipo: 'ebook_sem_arquivo', gravidade: noAr(c.statusEditorial) ? 'erro' : 'atencao', area: 'explorar', titulo: c.titulo || 'E-book sem título', detalhe: 'O e-book não tem arquivo PDF disponível.', destino: `/admin/conteudos/${c.id}`, textoDestino: 'Escolher arquivo' });
    else if (faltas.length) lista.push({ id: `sem_essenciais:${c.id}`, tipo: 'sem_essenciais', gravidade: noAr(c.statusEditorial) ? 'erro' : 'atencao', area, titulo: c.titulo || 'Conteúdo sem título', detalhe: faltas.map((f) => f.texto).join(' '), destino: `/admin/conteudos/${c.id}`, textoDestino: 'Completar' });
    if (noAr(c.statusEditorial) && c.midiaId && !midiaDisponivel(c, midias)) lista.push({ id: `midia_indisponivel:${c.id}`, tipo: 'midia_indisponivel', gravidade: 'erro', area, titulo: c.titulo, detalhe: 'O arquivo deste conteúdo foi removido ou não está disponível. O assinante não consegue abrir.', destino: `/admin/conteudos/${c.id}`, textoDestino: 'Trocar arquivo' });
  }

  for (const cf of conflitosDeProgramacao(base, conteudos, agora)) lista.push(cf);
  return lista;
}

/** Programações que não se sustentam: dia duplicado, item fora do ar na data ou de outro tipo. */
export function conflitosDeProgramacao(base: BaseEditorial, conteudos: Map<Id, Conteudo>, agora: Date = new Date()): Necessidade[] {
  const lista: Necessidade[] = [];
  const hoje = dataCivil(agora);
  const porDia = new Map<DataCivil, number>();
  for (const p of base.calendarioAudio) porDia.set(p.data, (porDia.get(p.data) ?? 0) + 1);
  for (const p of base.calendarioAudio) {
    if (p.data < hoje) continue;
    const c = conteudos.get(p.conteudoId);
    const motivo =
      (porDia.get(p.data) ?? 0) > 1
        ? 'Há mais de um áudio programado para o mesmo dia.'
        : !c
          ? 'O conteúdo programado não existe mais.'
          : !c.espacos.includes('audio_do_dia') || c.tipoMidia !== 'audio'
            ? 'O conteúdo programado não é um áudio do dia.'
            : !estaraNoAr(c, p.data)
              ? 'O conteúdo não estará publicado nesta data.'
              : null;
    if (motivo) lista.push({ id: `conflito:audio:${p.data}:${p.conteudoId}`, tipo: 'conflito', gravidade: 'erro', area: 'hoje', titulo: `Áudio do dia em ${formatarDataCivil(p.data)}`, detalhe: motivo, destino: `/admin/conteudos/audios-diarios?data=${p.data}`, textoDestino: 'Rever programação' });
  }
  const perguntas = new Map(base.perguntas.map((p) => [p.id, p]));
  const porDiaPergunta = new Map<DataCivil, number>();
  for (const p of base.programacaoPerguntas) porDiaPergunta.set(p.data, (porDiaPergunta.get(p.data) ?? 0) + 1);
  for (const p of base.programacaoPerguntas) {
    if (p.data < hoje) continue;
    const q = perguntas.get(p.perguntaId);
    const motivo = (porDiaPergunta.get(p.data) ?? 0) > 1 ? 'Há mais de uma pergunta programada para o mesmo dia.' : !q ? 'A pergunta programada não existe mais.' : !estaraNoAr(q, p.data) ? 'A pergunta não estará publicada nesta data.' : null;
    if (motivo) lista.push({ id: `conflito:pergunta:${p.data}:${p.perguntaId}`, tipo: 'conflito', gravidade: 'erro', area: 'diario', titulo: `Pergunta do diário em ${formatarDataCivil(p.data)}`, detalhe: motivo, destino: `/admin/diario/perguntas?programar=${p.data}`, textoDestino: 'Rever programação' });
  }
  for (const e of base.evangelhos) {
    if (e.data < hoje || !e.audioConteudoId) continue;
    const c = conteudos.get(e.audioConteudoId);
    if (!c || !estaraNoAr(c, e.data)) lista.push({ id: `conflito:evangelho:${e.data}`, tipo: 'conflito', gravidade: 'atencao', area: 'espiritualidade', titulo: `Áudio do Evangelho em ${formatarDataCivil(e.data)}`, detalhe: 'O áudio associado não estará publicado nesta data.', destino: `/admin/evangelho?data=${e.data}`, textoDestino: 'Rever Evangelho' });
  }
  return lista;
}

/** Publicado, ou programado para entrar no ar até o fim daquele dia (America/Recife). */
export function estaraNoAr(item: { statusEditorial: StatusEditorial; publicarEm: string | null }, data: DataCivil): boolean {
  if (item.statusEditorial === 'publicado') return true;
  return item.statusEditorial === 'programado' && !!item.publicarEm && dataEmRecife(item.publicarEm) <= data;
}

/* ---------- Alimentação do aplicativo ---------- */

export interface ResumoArea {
  area: AreaApp;
  nome: string;
  /** O que a equipe alimenta nesta área, em linguagem simples. */
  conteudos: string;
  total: number;
  publicados: number;
  programados: number;
  incompletos: number;
  ultimaAtualizacao: { em: string; por: string } | null;
  necessidades: number;
  gerenciar: string;
  previa: string;
}

interface DefinicaoArea {
  nome: string;
  conteudos: string;
  gerenciar: string;
  previa: string;
}

export const AREAS_APP: Record<AreaApp, DefinicaoArea> = {
  hoje: { nome: 'Hoje', conteudos: 'Áudio do dia, mensagens de acolhimento e pausa diária', gerenciar: '/admin/hoje', previa: '/app/hoje' },
  espiritualidade: { nome: 'Minha Espiritualidade', conteudos: 'Evangelho do dia, orações, leituras, exame de consciência e retiros', gerenciar: '/admin/modulos/espiritualidade', previa: '/app/espiritualidade' },
  mente: { nome: 'Minha Mente', conteudos: 'Categorias, áudios, reflexões, exercícios e treinamentos', gerenciar: '/admin/modulos/mente', previa: '/app/mente' },
  pausa: { nome: 'Preciso de uma Pausa', conteudos: 'Categorias de acolhimento, áudios e reflexões', gerenciar: '/admin/modulos/pausa', previa: '/app/pausa' },
  escola: { nome: 'Escola da Vida', conteudos: 'Categorias, cursos, séries, treinamentos, módulos e aulas', gerenciar: '/admin/modulos/escola', previa: '/app/escola' },
  travessias: { nome: 'Travessias e retiros', conteudos: 'Travessias, retiros e Retiro Quaresmal, com etapas e calendário', gerenciar: '/admin/travessias', previa: '/app/travessias' },
  explorar: { nome: 'Explorar', conteudos: 'Áreas, destaques, recomendados, novidades e bibliotecas', gerenciar: '/admin/explorar', previa: '/app/explorar' },
  diario: { nome: 'Meu Diário', conteudos: 'Perguntas do dia, temáticas e de jornadas, e sua programação', gerenciar: '/admin/diario/perguntas', previa: '/app/diario' },
  planner: { nome: 'Meu Planner', conteudos: 'Modelos de planejamento, hábitos, checklists e categorias de metas', gerenciar: '/admin/planner/modelos', previa: '/app/planner/modelos' },
  ajuda: { nome: 'Ajuda com o aplicativo', conteudos: 'Canais oficiais de suporte e textos institucionais', gerenciar: '/admin/institucional', previa: '/app/ajuda' },
};
export const ORDEM_AREAS = Object.keys(AREAS_APP) as AreaApp[];

/** Itens de cada área, contados com as mesmas regras do aplicativo. */
export function alimentacaoPorArea(base: BaseEditorial, necessidades: Necessidade[], agora: Date = new Date()): ResumoArea[] {
  const categorias = new Map(base.categorias.map((c) => [c.id, c]));
  type Item = { chave: string; statusEditorial: StatusEditorial; publicarEm: string | null; faltas: number };
  const porArea = new Map<AreaApp, Item[]>(ORDEM_AREAS.map((a) => [a, []]));
  const incluir = (a: AreaApp, i: Item) => porArea.get(a)?.push(i);
  for (const c of base.conteudos) {
    if (c.somenteEmColecao) continue;
    const item = { chave: `conteudo:${c.id}`, statusEditorial: c.statusEditorial, publicarEm: c.publicarEm, faltas: faltasDoConteudo(c, base).length };
    const areas = new Set<AreaApp>([areaDoConteudo(c, categorias), ...c.categoriasSecundarias.map((id) => categorias.get(id)).filter((k): k is Categoria => !!k).map((k) => AREA_DO_MODULO[k.modulo])]);
    if (c.bibliotecas.length) areas.add('explorar');
    for (const a of areas) incluir(a, item);
  }
  for (const j of base.jornadas) incluir(areaDaJornada(j), { chave: `jornada:${j.id}`, statusEditorial: j.statusEditorial, publicarEm: j.publicarEm, faltas: faltasDaJornada(j, base).length });
  for (const p of base.perguntas) incluir('diario', { chave: `pergunta:${p.id}`, statusEditorial: p.statusEditorial, publicarEm: p.publicarEm, faltas: faltasDaPergunta(p, base).length });
  for (const m of base.modelos) incluir('planner', { chave: `modelo:${m.id}`, statusEditorial: m.statusEditorial, publicarEm: m.publicarEm, faltas: faltasDoModelo(m).length });
  const listasDaArea: Partial<Record<AreaApp, string[]>> = {
    hoje: ['mensagens:lista', 'calendario_audio:lista'],
    espiritualidade: base.evangelhos.map((e) => `evangelho:${e.data}`),
    explorar: ['vitrine:lista'],
    diario: ['programacao_pergunta:lista'],
    planner: ['categorias_meta:lista'],
    ajuda: ['canais:lista'],
  };
  return ORDEM_AREAS.map((area) => {
    const itens = porArea.get(area) ?? [];
    const chaves = [...itens.map((i) => i.chave), ...(listasDaArea[area] ?? [])];
    const ultima = chaves
      .map((k) => base.atualizacoes[k])
      .filter((x): x is { em: string; por: string } => !!x)
      .sort((a, b) => b.em.localeCompare(a.em))[0];
    const vivos = itens.filter((i) => i.statusEditorial !== 'arquivado');
    return {
      area,
      ...AREAS_APP[area],
      total: vivos.length,
      publicados: itens.filter((i) => visivelAoAssinante(i, agora)).length,
      programados: itens.filter((i) => i.statusEditorial === 'programado' && !visivelAoAssinante(i, agora)).length,
      incompletos: vivos.filter((i) => i.faltas > 0).length,
      ultimaAtualizacao: ultima ?? null,
      necessidades: necessidades.filter((n) => n.area === area).length,
    };
  });
}

/* ---------- Calendário editorial ---------- */

export type TipoEvento = 'publicacao' | 'evangelho' | 'pergunta' | 'audio_do_dia' | 'fim_validade';
export const ROTULO_EVENTO: Record<TipoEvento, string> = {
  publicacao: 'Publicação programada',
  evangelho: 'Evangelho do dia',
  pergunta: 'Pergunta do diário',
  audio_do_dia: 'Áudio do dia',
  fim_validade: 'Fim da validade',
};

export interface EventoCalendario {
  id: string;
  data: DataCivil;
  /** Hora em Recife, quando houver (publicações programadas). */
  hora: string | null;
  tipo: TipoEvento;
  titulo: string;
  area: AreaApp;
  status: StatusEditorial | null;
  tipoConteudo: TipoEditorial | 'jornada' | 'pergunta' | 'modelo' | 'evangelho';
  destino: string;
  conflito: string | null;
}

export interface Sazonalidade {
  nome: string;
  inicio: DataCivil;
  fim: DataCivil;
}

const horaEmRecife = (iso: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Recife', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

/** Tudo o que tem data no editorial, no intervalo. Programação editorial; a distribuição por pessoa é do PROMPT 11. */
export function eventosDoCalendario(base: BaseEditorial, de: DataCivil, ate: DataCivil, agora: Date = new Date()): EventoCalendario[] {
  const dentro = (d: DataCivil) => d >= de && d <= ate;
  const lista: EventoCalendario[] = [];
  const categorias = new Map(base.categorias.map((c) => [c.id, c]));
  const materiais = idsDeMateriais(base);
  const conteudos = new Map(base.conteudos.map((c) => [c.id, c]));
  const conflitos = new Map(conflitosDeProgramacao(base, conteudos, agora).map((c) => [c.id, c.detalhe]));
  for (const c of base.conteudos) {
    if (c.statusEditorial === 'programado' && c.publicarEm && dentro(dataEmRecife(c.publicarEm)))
      lista.push({ id: `pub:${c.id}`, data: dataEmRecife(c.publicarEm), hora: horaEmRecife(c.publicarEm), tipo: 'publicacao', titulo: c.titulo, area: areaDoConteudo(c, categorias), status: situacaoEditorial(c, agora), tipoConteudo: tipoEditorial(c, materiais), destino: `/admin/conteudos/${c.id}`, conflito: null });
    if (c.validadeAte && dentro(c.validadeAte) && c.statusEditorial !== 'arquivado')
      lista.push({ id: `val:${c.id}`, data: c.validadeAte, hora: null, tipo: 'fim_validade', titulo: c.titulo, area: areaDoConteudo(c, categorias), status: situacaoEditorial(c, agora), tipoConteudo: tipoEditorial(c, materiais), destino: `/admin/conteudos/${c.id}`, conflito: null });
  }
  for (const j of base.jornadas)
    if (j.statusEditorial === 'programado' && j.publicarEm && dentro(dataEmRecife(j.publicarEm)))
      lista.push({ id: `pub:${j.id}`, data: dataEmRecife(j.publicarEm), hora: horaEmRecife(j.publicarEm), tipo: 'publicacao', titulo: j.titulo, area: areaDaJornada(j), status: situacaoEditorial(j, agora), tipoConteudo: 'jornada', destino: `/admin/jornadas/${j.id}`, conflito: null });
  for (const p of base.perguntas)
    if (p.statusEditorial === 'programado' && p.publicarEm && dentro(dataEmRecife(p.publicarEm)))
      lista.push({ id: `pub:${p.id}`, data: dataEmRecife(p.publicarEm), hora: horaEmRecife(p.publicarEm), tipo: 'publicacao', titulo: p.texto, area: 'diario', status: situacaoEditorial(p, agora), tipoConteudo: 'pergunta', destino: `/admin/diario/perguntas/${p.id}`, conflito: null });
  for (const e of base.evangelhos)
    if (dentro(e.data)) lista.push({ id: `ev:${e.data}`, data: e.data, hora: null, tipo: 'evangelho', titulo: e.referencia ?? 'Evangelho sem referência', area: 'espiritualidade', status: null, tipoConteudo: 'evangelho', destino: `/admin/evangelho?data=${e.data}`, conflito: conflitos.get(`conflito:evangelho:${e.data}`) ?? null });
  const perguntas = new Map(base.perguntas.map((p) => [p.id, p]));
  for (const p of base.programacaoPerguntas)
    if (dentro(p.data)) {
      const q = perguntas.get(p.perguntaId);
      lista.push({ id: `perg:${p.data}:${p.perguntaId}`, data: p.data, hora: null, tipo: 'pergunta', titulo: q?.texto ?? 'Pergunta que não existe mais', area: 'diario', status: q?.statusEditorial ?? null, tipoConteudo: 'pergunta', destino: `/admin/diario/perguntas?programar=${p.data}`, conflito: conflitos.get(`conflito:pergunta:${p.data}:${p.perguntaId}`) ?? null });
    }
  for (const p of base.calendarioAudio)
    if (dentro(p.data)) {
      const c = conteudos.get(p.conteudoId);
      lista.push({ id: `audio:${p.data}:${p.conteudoId}`, data: p.data, hora: null, tipo: 'audio_do_dia', titulo: c?.titulo ?? 'Conteúdo que não existe mais', area: 'hoje', status: c ? situacaoEditorial(c, agora) : null, tipoConteudo: 'audio', destino: `/admin/conteudos/audios-diarios?data=${p.data}`, conflito: conflitos.get(`conflito:audio:${p.data}:${p.conteudoId}`) ?? null });
    }
  return lista.sort((a, b) => a.data.localeCompare(b.data) || (a.hora ?? '').localeCompare(b.hora ?? '') || a.titulo.localeCompare(b.titulo));
}

/** Períodos litúrgicos e editoriais cadastrados nos conteúdos, coleções e perguntas. */
export function sazonalidades(base: Pick<BaseEditorial, 'conteudos' | 'jornadas' | 'perguntas'>, de: DataCivil, ate: DataCivil): Sazonalidade[] {
  const mapa = new Map<string, Sazonalidade>();
  for (const j of [...base.conteudos.map((c) => c.janela), ...base.jornadas.map((x) => x.janela), ...base.perguntas.map((p) => p.janela)]) if (j && j.fim >= de && j.inicio <= ate) mapa.set(`${j.nome}:${j.inicio}`, { nome: j.nome, inicio: j.inicio, fim: j.fim });
  return [...mapa.values()].sort((a, b) => a.inicio.localeCompare(b.inicio));
}

/* ---------- Arquivos ---------- */

export type TipoArquivo = 'audio' | 'video' | 'imagem' | 'pdf' | 'legenda';

/**
 * Formatos aceitos e limites da demonstração (arquivos ficam no navegador). SVG e HTML não são
 * aceitos porque podem conter código. Fase 2: o servidor valida de novo antes de guardar.
 */
export const FORMATOS: Record<TipoArquivo, { mimes: string[]; extensoes: string[]; maxBytes: number; rotulo: string }> = {
  audio: { mimes: ['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/webm'], extensoes: ['mp3', 'm4a', 'aac', 'ogg', 'oga', 'wav', 'weba'], maxBytes: 50 * 1024 * 1024, rotulo: 'MP3, M4A, AAC, OGG, WAV ou WEBA, até 50 MB' },
  video: { mimes: ['video/mp4', 'video/webm'], extensoes: ['mp4', 'webm'], maxBytes: 100 * 1024 * 1024, rotulo: 'MP4 ou WEBM, até 100 MB' },
  imagem: { mimes: ['image/jpeg', 'image/png', 'image/webp'], extensoes: ['jpg', 'jpeg', 'png', 'webp'], maxBytes: 5 * 1024 * 1024, rotulo: 'JPG, PNG ou WEBP, até 5 MB' },
  pdf: { mimes: ['application/pdf'], extensoes: ['pdf'], maxBytes: 30 * 1024 * 1024, rotulo: 'PDF, até 30 MB' },
  legenda: { mimes: ['text/vtt'], extensoes: ['vtt'], maxBytes: 1024 * 1024, rotulo: 'WebVTT (.vtt), até 1 MB' },
};

const comeca = (b: Uint8Array, ...seq: number[]) => seq.every((v, i) => b[i] === v);
const texto = (b: Uint8Array, inicio: number, s: string) => [...s].every((ch, i) => b[inicio + i] === ch.charCodeAt(0));

/** Confere os primeiros bytes com o formato declarado: a extensão sozinha não basta. */
export function assinaturaConfere(tipo: TipoArquivo, b: Uint8Array): boolean {
  switch (tipo) {
    case 'pdf':
      return texto(b, 0, '%PDF-');
    case 'imagem':
      return comeca(b, 0xff, 0xd8, 0xff) || comeca(b, 0x89, 0x50, 0x4e, 0x47) || (texto(b, 0, 'RIFF') && texto(b, 8, 'WEBP'));
    case 'video':
      return texto(b, 4, 'ftyp') || comeca(b, 0x1a, 0x45, 0xdf, 0xa3);
    case 'audio':
      return texto(b, 0, 'ID3') || (b[0] === 0xff && ((b[1] ?? 0) & 0xe0) === 0xe0) || texto(b, 0, 'OggS') || (texto(b, 0, 'RIFF') && texto(b, 8, 'WAVE')) || texto(b, 4, 'ftyp') || comeca(b, 0x1a, 0x45, 0xdf, 0xa3);
    case 'legenda':
      return texto(b, b[0] === 0xef ? 3 : 0, 'WEBVTT');
  }
}

/** Erro em linguagem simples, ou null quando o arquivo pode ser aceito. */
export function validarArquivo(tipo: TipoArquivo, arquivo: { nome: string; tipo: string; tamanhoBytes: number }, inicio: Uint8Array): string | null {
  const regra = FORMATOS[tipo];
  const extensao = arquivo.nome.toLowerCase().split('.').pop() ?? '';
  if (arquivo.tamanhoBytes === 0) return 'O arquivo está vazio.';
  if (!regra.extensoes.includes(extensao) || (arquivo.tipo && !regra.mimes.includes(arquivo.tipo))) return `Formato não aceito. Use ${regra.rotulo}.`;
  if (arquivo.tamanhoBytes > regra.maxBytes) return `O arquivo é maior que o permitido. Use ${regra.rotulo}.`;
  if (!assinaturaConfere(tipo, inicio)) return 'O conteúdo do arquivo não corresponde ao formato informado. Escolha outro arquivo.';
  return null;
}

/** Tipo da mídia a partir do arquivo escolhido. */
export function tipoDoArquivo(nome: string): TipoArquivo | null {
  const extensao = nome.toLowerCase().split('.').pop() ?? '';
  return (Object.keys(FORMATOS) as TipoArquivo[]).find((t) => FORMATOS[t].extensoes.includes(extensao)) ?? null;
}

/** Mime a guardar: o declarado quando aceito, senão o primeiro do tipo. */
export const mimeDoArquivo = (tipo: TipoArquivo, declarado: string) => (FORMATOS[tipo].mimes.includes(declarado) ? declarado : (FORMATOS[tipo].mimes[0] ?? 'application/octet-stream'));

export const ehDataCivil = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));

/* ---------- Lista de conteúdos (mesmos critérios dos indicadores) ---------- */

export interface CriteriosConteudos {
  status?: StatusEditorial | null;
  tipo?: TipoEditorial | null;
  modulo?: ModuloConteudo | null;
  filtro?: 'incompletos' | 'materiais' | null;
  /** Só o que o assinante vê agora. */
  disponivel?: boolean;
  termo?: string;
}

export function filtrarConteudos(base: BaseEditorial, c: CriteriosConteudos, agora: Date = new Date()): Conteudo[] {
  const materiais = idsDeMateriais(base);
  const categorias = new Map(base.categorias.map((k) => [k.id, k]));
  const termo = normalizar(c.termo ?? '');
  return base.conteudos.filter(
    (x) =>
      (!c.status || situacaoEditorial(x, agora) === c.status) &&
      (!c.tipo || tipoEditorial(x, materiais) === c.tipo) &&
      (!c.modulo || [x.categoriaId, ...x.categoriasSecundarias].some((id) => categorias.get(id)?.modulo === c.modulo)) &&
      (c.filtro !== 'incompletos' || (x.statusEditorial !== 'arquivado' && faltasDoConteudo(x, base).length > 0)) &&
      (c.filtro !== 'materiais' || materiais.has(x.id)) &&
      (!c.disponivel || visivelAoAssinante(x, agora)) &&
      (!termo || normalizar(`${x.titulo} ${x.descricao} ${x.palavrasChave.join(' ')}`).includes(termo)),
  );
}

export const NOME_MODULO: Record<ModuloConteudo, string> = { espiritualidade: 'Minha Espiritualidade', mente: 'Minha Mente', pausa: 'Preciso de uma Pausa', escola: 'Escola da Vida', explorar: 'Explorar' };

/** Opções de categoria com módulo e categoria mãe, para escolher sem ambiguidade. */
export function opcoesDeCategoria(categorias: Categoria[], incluirId?: Id | null): Array<{ valor: string; texto: string }> {
  const porId = new Map(categorias.map((c) => [c.id, c]));
  return categorias
    .filter((c) => (c.ativa && !c.arquivada) || c.id === incluirId)
    .map((c) => {
      const pai = c.paiId ? porId.get(c.paiId) : null;
      return { valor: c.id, texto: [NOME_MODULO[c.modulo], pai?.nome, c.nome].filter(Boolean).join(' · ') };
    })
    .sort((a, b) => a.texto.localeCompare(b.texto, 'pt-BR'));
}
