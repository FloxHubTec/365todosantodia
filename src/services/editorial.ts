/**
 * Gestão editorial (PROMPT 10). Lê e grava a mesma base que o aplicativo usa: o que a equipe
 * publica aqui aparece no app pelas mesmas leituras, sem cópia. Cada ação confere a permissão
 * do módulo correspondente, registra quem fez e quando, e guarda a versão anterior.
 * Elegibilidade comercial (planos) fica na matriz de Planos: uma só fonte (PROMPT 09).
 */
import { repositorios } from '@/adapters';
import { provedorDados } from '@/config/ambiente';
import type {
  Acao,
  AlteracaoEditorial,
  ArquivoMidia,
  Autor,
  AutorEditorial,
  BaseEditorial,
  CanalSuporte,
  Categoria,
  CategoriaPergunta,
  Conteudo,
  DataCivil,
  EvangelhoDoDia,
  Id,
  Jornada,
  ModeloPlanner,
  ModuloChave,
  PerguntaDiario,
  StatusEditorial,
  TipoItemEditorial,
  VersaoEditorial,
  VitrineExplorar,
} from '@/types';
import { ErroAcesso, ErroEditorial } from '@/types/erros';
import {
  acoesPossiveis,
  alimentacaoPorArea,
  aplicarAcao,
  calcularIndicadores,
  calcularNecessidades,
  enderecoCanalValido,
  estaraNoAr,
  faltasDaJornada,
  faltasDaPergunta,
  faltasDoConteudo,
  faltasDoEvangelho,
  faltasDoModelo,
  linhaLimpa,
  mimeDoArquivo,
  slugDe,
  statusAoSalvar,
  textoLimpo,
  validarArquivo,
  vinculosDaCategoria,
  vinculosDaMidia,
  vinculosDoAutor,
  vinculosDoConteudo,
  ROTULO_ACAO,
  ROTULO_GRAVIDADE,
  ROTULO_NECESSIDADE,
  ROTULO_STATUS,
  ROTULO_TIPO,
  AREAS_APP,
  NOME_MODULO,
  filtrarConteudos,
  idsDeMateriais,
  situacaoEditorial,
  tipoEditorial,
  type AcaoEditorial,
  type AreaApp,
  type CriteriosConteudos,
  type Falta,
  type Necessidade,
  type TipoArquivo,
  type TipoNecessidade,
} from '@/utils/editorial';
import { gerarCsvTabela, type ColunaCsv } from '@/utils/csv';
import { dataCivil, formatarDataHora } from '@/utils/formatacao';
import { formatarDataCivil } from '@/utils/periodos';
import { exigir, registrarOperacao, type Operador } from './gestao';
import { pode } from './permissoes';

/** No modo simulado o acervo inteiro é de demonstração; com dados reais, um item novo é material de trabalho. */
const DEMONSTRATIVO = provedorDados === 'mock';

/** Módulos de leitura da central: basta um deles para abrir a base editorial. */
const MODULOS_EDITORIAIS: ModuloChave[] = ['editorial', 'conteudos', 'jornadas', 'midias', 'categorias', 'autores', 'audios_diarios', 'perguntas_diario', 'modelos_planner', 'areas_app', 'institucional'];

function exigirLeitura(op: Operador | null): asserts op is Operador {
  if (!op || !MODULOS_EDITORIAIS.some((m) => pode(op.ctx, m, 'visualizar'))) throw new ErroAcesso('sem_permissao');
}

const autorDe = (op: Operador): AutorEditorial => ({ id: op.autor.id, nome: op.autor.nome, perfil: op.perfil });

export async function obterBaseEditorial(op: Operador | null): Promise<BaseEditorial> {
  exigirLeitura(op);
  return repositorios.editorial.obterBase();
}

/** Central: indicadores, pendências e alimentação por área, tudo da mesma base. */
export async function obterPainelEditorial(op: Operador | null, agora: Date = new Date()) {
  const base = await obterBaseEditorial(op);
  const necessidades = calcularNecessidades(base, agora);
  return { base, indicadores: calcularIndicadores(base, agora), necessidades, areas: alimentacaoPorArea(base, necessidades, agora) };
}

export async function listarAlteracoesRecentes(op: Operador | null, limite = 10): Promise<AlteracaoEditorial[]> {
  exigirLeitura(op);
  return (await repositorios.editorial.listarAlteracoes()).slice(0, limite);
}

export async function obterHistorico(op: Operador | null, tipo: TipoItemEditorial, id: Id): Promise<{ alteracoes: AlteracaoEditorial[]; versoes: VersaoEditorial<unknown>[] }> {
  exigirLeitura(op);
  const [alteracoes, versoes] = await Promise.all([repositorios.editorial.listarAlteracoes({ tipo, itemId: id }), repositorios.editorial.listarVersoes(tipo, id)]);
  return { alteracoes, versoes };
}

/** Planos que liberam cada item, como a matriz de Planos define (só leitura aqui). */
export async function planosEfetivos(op: Operador | null): Promise<Map<Id, Id[]>> {
  exigirLeitura(op);
  const itens = await repositorios.planos.listarItensVinculaveis();
  return new Map(itens.map((i) => [i.id, i.planosAutorizados]));
}

/* ---------- Gravação comum ---------- */

async function gravar<T>(op: Operador, tipo: TipoItemEditorial, id: Id, dados: T, anterior: T | null, acao: string, resumo: string) {
  const versionarAnterior = anterior === null ? undefined : { versao: (await repositorios.editorial.listarVersoes(tipo, id)).length + 1, dados: anterior };
  await repositorios.editorial.salvar(tipo, id, dados, { acao, resumo, autor: autorDe(op), versionarAnterior });
}

function exigirSalvar(op: Operador | null, modulo: ModuloChave, novo: boolean): asserts op is Operador {
  exigir(op, modulo, 'visualizar');
  exigir(op, modulo, novo ? 'criar' : 'editar');
}

function bloquearSeNecessario(status: StatusEditorial | 'bloqueado', anterior: StatusEditorial | null, faltas: Falta[]): asserts status is StatusEditorial {
  if (status !== 'bloqueado') return;
  if (anterior === 'arquivado') throw new ErroEditorial('Este item está arquivado. Restaure antes de editar.');
  throw new ErroEditorial('Este item está no ar. Preencha as informações essenciais antes de salvar, ou despublique para ajustar com calma.', faltas);
}

// Identificador completo: as tabelas reais usam uuid, e a demonstração aceita qualquer texto.
const novoId = () => crypto.randomUUID();

/* ---------- Conteúdos ---------- */

function limparConteudo(c: Conteudo): Conteudo {
  const paragrafos = (p: string[] | null) => (p ? p.map((x) => textoLimpo(x)).filter(Boolean) : null);
  return {
    ...c,
    titulo: linhaLimpa(c.titulo),
    descricao: textoLimpo(c.descricao),
    palavrasChave: c.palavrasChave.map(linhaLimpa).filter(Boolean),
    texto: paragrafos(c.texto),
    fonte: c.fonte ? linhaLimpa(c.fonte) || null : null,
    roteiro: c.roteiro ? c.roteiro.map((e) => ({ titulo: linhaLimpa(e.titulo), texto: e.texto.map(textoLimpo).filter(Boolean) })).filter((e) => e.titulo || e.texto.length) : null,
    checklist: c.checklist ? c.checklist.map(linhaLimpa).filter(Boolean) : null,
    categoriasSecundarias: [...new Set(c.categoriasSecundarias.filter((id) => id !== c.categoriaId))],
    materiais: [...new Set(c.materiais.filter((id) => id !== c.id))],
  };
}

/** Novo conteúdo em branco do tipo escolhido. Começa como rascunho, liberado em todos os planos. */
export function conteudoEmBranco(tipoMidia: Conteudo['tipoMidia'], extras: Partial<Conteudo> = {}, hoje: DataCivil): Conteudo {
  return {
    id: novoId(),
    titulo: '',
    autorId: '',
    descricao: '',
    categoriaId: '',
    categoriasSecundarias: [],
    palavrasChave: [],
    tipoMidia,
    midiaId: null,
    arquivoUrl: null,
    formato: null,
    tamanhoBytes: null,
    paginas: null,
    legendas: [],
    capaUrl: null,
    duracaoSegundos: null,
    texto: tipoMidia === 'texto' || tipoMidia === 'exercicio' ? [] : null,
    fonte: null,
    roteiro: null,
    checklist: null,
    pratica: null,
    materiais: [],
    bibliotecas: [],
    somenteEmColecao: false,
    dataProducao: hoje,
    dataPublicacao: hoje,
    classificacaoTemporal: 'atemporal',
    dataEspecifica: null,
    janela: null,
    reutilizavel: true,
    espacos: [],
    statusEditorial: 'rascunho',
    publicarEm: null,
    planosAutorizados: [],
    permiteDownload: false,
    validadeAte: null,
    indisponivel: false,
    demonstrativo: DEMONSTRATIVO,
    ...extras,
  };
}

export async function salvarConteudo(op: Operador | null, entrada: Conteudo): Promise<{ conteudo: Conteudo; faltas: Falta[] }> {
  const base = await obterBaseEditorial(op);
  const existente = base.conteudos.find((c) => c.id === entrada.id) ?? null;
  exigirSalvar(op, 'conteudos', !existente);
  const limpo = limparConteudo(entrada);
  const faltas = faltasDoConteudo(limpo, base);
  const status = statusAoSalvar(existente?.statusEditorial ?? null, faltas.length);
  bloquearSeNecessario(status, existente?.statusEditorial ?? null, faltas);
  // Planos são definidos na matriz de Planos: o editor não cria uma segunda fonte.
  const conteudo: Conteudo = { ...limpo, statusEditorial: status, publicarEm: status === 'programado' ? limpo.publicarEm : null, planosAutorizados: existente?.planosAutorizados ?? [] };
  await gravar(op, 'conteudo', conteudo.id, conteudo, existente, existente ? 'editar' : 'criar', existente ? `Alterado. Situação: ${ROTULO_STATUS[status]}` : `Cadastrado como ${ROTULO_STATUS[status].toLowerCase()}`);
  return { conteudo, faltas };
}

/**
 * Material realmente diferente vira conteúdo novo só por decisão editorial (PROMPT 11, seção 4;
 * RN-16.3). A cópia começa em rascunho, com outro id: para o motor, é inédita para todos. O
 * original segue com o histórico e as distribuições já feitas.
 */
export async function cadastrarComoNovo(op: Operador | null, id: Id, motivo: string, hoje: DataCivil): Promise<Conteudo> {
  exigirSalvar(op, 'conteudos', true);
  const base = await obterBaseEditorial(op);
  const original = base.conteudos.find((c) => c.id === id);
  if (!original) throw new ErroEditorial('Este conteúdo não existe mais.');
  const explicacao = motivo.trim();
  if (explicacao.length < 10) throw new ErroEditorial('Explique em uma frase por que este material é outro conteúdo.', [{ campo: 'motivo', texto: 'Escreva pelo menos 10 caracteres.' }]);
  const novo: Conteudo = {
    ...original,
    id: novoId(),
    titulo: original.titulo,
    statusEditorial: 'rascunho',
    publicarEm: null,
    dataProducao: hoje,
    dataPublicacao: hoje,
    planosAutorizados: [],
    derivadoDe: original.id,
  };
  await gravar(op, 'conteudo', novo.id, novo, null, 'criar', `Cadastrado como conteúdo novo a partir de "${original.titulo}". Motivo: ${explicacao}`);
  return novo;
}

/* ---------- Ações de publicação (conteúdo, jornada, pergunta, modelo) ---------- */

type TipoPublicavel = 'conteudo' | 'jornada' | 'pergunta' | 'modelo';
const MODULO_DO_TIPO: Record<TipoPublicavel, ModuloChave> = { conteudo: 'conteudos', jornada: 'jornadas', pergunta: 'perguntas_diario', modelo: 'modelos_planner' };

function itemPublicavel(base: BaseEditorial, tipo: TipoPublicavel, id: Id): { item: Conteudo | Jornada | PerguntaDiario | ModeloPlanner; faltas: Falta[] } | null {
  if (tipo === 'conteudo') {
    const c = base.conteudos.find((x) => x.id === id);
    return c ? { item: c, faltas: faltasDoConteudo(c, base) } : null;
  }
  if (tipo === 'jornada') {
    const j = base.jornadas.find((x) => x.id === id);
    return j ? { item: j, faltas: faltasDaJornada(j, base) } : null;
  }
  if (tipo === 'pergunta') {
    const p = base.perguntas.find((x) => x.id === id);
    return p ? { item: p, faltas: faltasDaPergunta(p, base) } : null;
  }
  const m = base.modelos.find((x) => x.id === id);
  return m ? { item: m, faltas: faltasDoModelo(m) } : null;
}

/** Ações que a pessoa pode fazer agora neste item. */
export function acoesDoItem(op: Operador | null, tipo: TipoPublicavel, status: StatusEditorial, faltas: number): AcaoEditorial[] {
  if (!op) return [];
  const modulo = MODULO_DO_TIPO[tipo];
  return acoesPossiveis(status, faltas, (a: Acao) => pode(op.ctx, modulo, a));
}

/**
 * Aprovar, devolver, publicar, programar, despublicar, arquivar ou restaurar. Publicação futura
 * fica `programado` e só aparece ao assinante quando a data chega (RN-03.3).
 */
export async function executarAcao(op: Operador | null, tipo: TipoPublicavel, id: Id, acao: AcaoEditorial, { quando, agora = new Date() }: { quando?: string | null; agora?: Date } = {}) {
  exigirLeitura(op);
  const base = await repositorios.editorial.obterBase();
  const encontrado = itemPublicavel(base, tipo, id);
  if (!encontrado) throw new ErroEditorial('Este item não existe mais. Atualize a lista.');
  const { item, faltas } = encontrado;
  if (!acoesDoItem(op, tipo, item.statusEditorial, faltas.length).includes(acao)) {
    if (faltas.length && (acao === 'publicar' || acao === 'programar' || acao === 'aprovar')) throw new ErroEditorial('Faltam informações essenciais para publicar.', faltas);
    throw new ErroAcesso('sem_permissao');
  }
  let novo: { statusEditorial: StatusEditorial; publicarEm: string | null };
  try {
    novo = aplicarAcao(item, acao, faltas.length, { quando, agora });
  } catch (e) {
    if (e instanceof Error && e.message === 'data_programacao') throw new ErroEditorial('Escolha uma data e hora futuras para programar.');
    throw e;
  }
  const dados = { ...item, ...novo };
  const resumo = acao === 'programar' && novo.publicarEm ? `Programado para ${new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Recife', dateStyle: 'short', timeStyle: 'short' }).format(new Date(novo.publicarEm))}` : ROTULO_ACAO[acao];
  await gravar(op, tipo, id, dados, item, acao, resumo);
  return dados;
}

/** Só o ADM Master apaga o que já foi ao ar, e só conteúdos e jornadas. */
export const podeExcluirPublicado = (op: Operador | null, tipo: string) => op?.perfil === 'master' && (tipo === 'conteudo' || tipo === 'jornada');

/**
 * Excluir o que não é usado em lugar nenhum. O que já foi ao ar se arquiva, salvo quando o
 * ADM Master decide apagar de vez.
 */
export async function excluirItem(op: Operador | null, tipo: 'conteudo' | 'jornada' | 'pergunta' | 'modelo', id: Id) {
  const base = await obterBaseEditorial(op);
  exigir(op, MODULO_DO_TIPO[tipo], 'excluir');
  const encontrado = itemPublicavel(base, tipo, id);
  if (!encontrado) return;
  const { item } = encontrado;
  const versoes = await repositorios.editorial.listarVersoes(tipo, id);
  const jaFoiAoAr = ['publicado', 'programado', 'despublicado'].includes(item.statusEditorial) || versoes.some((v) => ['publicado', 'programado'].includes((v.dados as { statusEditorial?: string }).statusEditorial ?? ''));
  if (jaFoiAoAr && !podeExcluirPublicado(op, tipo)) throw new ErroEditorial('Este item já foi publicado. Para preservar o histórico de quem o recebeu, arquive em vez de excluir.');
  if (tipo === 'conteudo') {
    // Datas do áudio diário que já passaram são histórico e não prendem o conteúdo.
    const hoje = dataCivil();
    const vinculos = vinculosDoConteudo(id, base).filter((v) => !(v.tipo === 'calendario' && v.id < hoje));
    if (vinculos.length) throw new ErroEditorial(`Este conteúdo é usado em: ${vinculos.map((v) => v.titulo).join('; ')}. Retire os vínculos antes de excluir.`);
  }
  await repositorios.editorial.remover(tipo, id, { resumo: jaFoiAoAr ? 'Excluído depois de publicado, pelo ADM Master' : 'Excluído antes de ser publicado', autor: autorDe(op) });
}

/* ---------- Jornadas, séries, cursos, treinamentos e retiros ---------- */

export function jornadaEmBranco(tipo: Jornada['tipo'], modulo: Jornada['modulo']): Jornada {
  const id = novoId();
  return {
    id,
    tipo,
    modulo,
    slug: id,
    titulo: '',
    subtitulo: null,
    descricao: '',
    finalidade: '',
    autorId: '',
    apresentadorId: null,
    categoriaId: null,
    capaUrl: null,
    duracaoDias: null,
    duracaoEstimadaMinutos: null,
    modulos: [],
    etapas: [],
    materiais: [],
    liberacao: { modo: tipo === 'serie' || tipo === 'curso' || tipo === 'treinamento' ? 'imediata' : 'diaria', inicioColetivo: null },
    palavrasChave: [],
    planosAutorizados: [],
    janela: null,
    edicao: null,
    acessoAposPeriodo: true,
    statusEditorial: 'rascunho',
    publicarEm: null,
    ordem: 999,
    demonstrativo: DEMONSTRATIVO,
  };
}

export const novaEtapa = (numero: number): Jornada['etapas'][number] => ({ id: novoId(), numero, titulo: '', descricao: null, moduloId: null, texto: null, conteudoIds: [], pergunta: null, materiais: [], liberaEm: null, planosAutorizados: [], permiteAnotacoes: true });
export const novoModulo = (): Jornada['modulos'][number] => ({ id: novoId(), titulo: '', descricao: null });

export async function salvarJornada(op: Operador | null, entrada: Jornada): Promise<{ jornada: Jornada; faltas: Falta[] }> {
  const base = await obterBaseEditorial(op);
  const existente = base.jornadas.find((j) => j.id === entrada.id) ?? null;
  exigirSalvar(op, 'jornadas', !existente);
  const opcional = (s: string | null) => (s ? linhaLimpa(s) || null : null);
  const limpa: Jornada = {
    ...entrada,
    titulo: linhaLimpa(entrada.titulo),
    subtitulo: opcional(entrada.subtitulo),
    descricao: textoLimpo(entrada.descricao),
    finalidade: textoLimpo(entrada.finalidade),
    edicao: opcional(entrada.edicao),
    slug: existente?.slug ?? (slugDe(entrada.titulo) || entrada.id),
    palavrasChave: entrada.palavrasChave.map(linhaLimpa).filter(Boolean),
    modulos: entrada.modulos.map((m) => ({ ...m, titulo: linhaLimpa(m.titulo), descricao: m.descricao ? textoLimpo(m.descricao) || null : null })),
    etapas: entrada.etapas.map((e, i) => ({
      ...e,
      numero: i + 1,
      titulo: linhaLimpa(e.titulo),
      descricao: e.descricao ? textoLimpo(e.descricao) || null : null,
      texto: e.texto ? e.texto.map(textoLimpo).filter(Boolean) : null,
      pergunta: e.pergunta ? linhaLimpa(e.pergunta) || null : null,
    })),
    planosAutorizados: existente?.planosAutorizados ?? [],
  };
  if (base.jornadas.some((j) => j.id !== limpa.id && j.slug === limpa.slug)) limpa.slug = `${limpa.slug}-${limpa.id.slice(-4)}`;
  const faltas = faltasDaJornada(limpa, base);
  const status = statusAoSalvar(existente?.statusEditorial ?? null, faltas.length);
  bloquearSeNecessario(status, existente?.statusEditorial ?? null, faltas);
  const jornada = { ...limpa, statusEditorial: status, publicarEm: status === 'programado' ? limpa.publicarEm : null };
  await gravar(op, 'jornada', jornada.id, jornada, existente, existente ? 'editar' : 'criar', existente ? `Alterada. ${jornada.etapas.length} etapas. Situação: ${ROTULO_STATUS[status]}` : `Cadastrada com ${jornada.etapas.length} etapas`);
  return { jornada, faltas };
}

/* ---------- Biblioteca de mídias ---------- */

export interface ArquivoEscolhido {
  nome: string;
  tipo: string;
  tamanhoBytes: number;
  conteudo: ArrayBuffer;
}

export interface DadosMidia {
  nome: string;
  origem: string;
  direitos: string;
  autor: string | null;
  permiteDownload: boolean;
  duracaoSegundos: number | null;
  paginas: number | null;
}

function conferirArquivo(tipo: TipoArquivo, arquivo: ArquivoEscolhido) {
  const erro = validarArquivo(tipo, arquivo, new Uint8Array(arquivo.conteudo.slice(0, 16)));
  if (erro) throw new ErroEditorial(erro);
}

function limparDadosMidia(d: DadosMidia): DadosMidia {
  const dados = { ...d, nome: linhaLimpa(d.nome), origem: linhaLimpa(d.origem), direitos: linhaLimpa(d.direitos), autor: d.autor ? linhaLimpa(d.autor) || null : null };
  if (dados.nome.length < 3) throw new ErroEditorial('Informe o nome da mídia, com pelo menos 3 letras.', [{ campo: 'nome', texto: 'Informe o nome da mídia, com pelo menos 3 letras.' }]);
  if (dados.direitos.length < 3) throw new ErroEditorial('Informe os direitos de uso. Só cadastre material com autorização.', [{ campo: 'direitos', texto: 'Informe os direitos de uso.' }]);
  return dados;
}

/** Cadastra um arquivo local. O arquivo é guardado como dado, nunca executado (seção 24). */
export async function cadastrarMidia(op: Operador | null, tipo: TipoArquivo, arquivo: ArquivoEscolhido, dados: DadosMidia): Promise<ArquivoMidia> {
  exigirSalvar(op, 'midias', true);
  conferirArquivo(tipo, arquivo);
  const d = limparDadosMidia(dados);
  const id = novoId();
  const formato = mimeDoArquivo(tipo, arquivo.tipo);
  const url = (await repositorios.editorial.guardarArquivo(id, 1, { ...arquivo, tipo: formato })) ?? '';
  const midia: ArquivoMidia = { id, tipo, nome: d.nome, formato, tamanhoBytes: arquivo.tamanhoBytes, duracaoSegundos: d.duracaoSegundos, paginas: d.paginas, url, origem: d.origem, direitos: d.direitos, versao: 1, status: 'ativo', permiteDownload: d.permiteDownload, autor: d.autor, cadastradoEm: new Date().toISOString(), local: !url };
  await gravar(op, 'midia', id, midia, null, 'criar', `Arquivo ${arquivo.nome} cadastrado`);
  return midia;
}

export async function editarMidia(op: Operador | null, id: Id, dados: DadosMidia): Promise<void> {
  const base = await obterBaseEditorial(op);
  exigirSalvar(op, 'midias', false);
  const atual = base.midias.find((m) => m.id === id);
  if (!atual) throw new ErroEditorial('Esta mídia não existe mais.');
  const d = limparDadosMidia(dados);
  await gravar(op, 'midia', id, { ...atual, ...d, url: atual.local ? '' : atual.url }, null, 'editar', 'Informações da mídia alteradas');
}

/**
 * Troca o arquivo mantendo a identidade: os conteúdos continuam apontando para a mesma mídia,
 * a versão anterior fica no histórico e cada distribuição guarda a versão que entregou.
 * Material substancialmente diferente pede um novo conteúdo (orientado na tela).
 */
export async function substituirArquivo(op: Operador | null, id: Id, arquivo: ArquivoEscolhido, motivo: string): Promise<ArquivoMidia> {
  const base = await obterBaseEditorial(op);
  exigirSalvar(op, 'midias', false);
  const atual = base.midias.find((m) => m.id === id);
  if (!atual || atual.status === 'removido') throw new ErroEditorial('Esta mídia não existe mais.');
  if (atual.tipo !== 'audio' && atual.tipo !== 'video' && atual.tipo !== 'pdf' && atual.tipo !== 'imagem' && atual.tipo !== 'legenda') throw new ErroEditorial('Tipo de mídia não aceita troca.');
  conferirArquivo(atual.tipo, arquivo);
  const resumo = linhaLimpa(motivo);
  if (resumo.length < 5) throw new ErroEditorial('Explique em poucas palavras o que mudou no arquivo.', [{ campo: 'motivo', texto: 'Explique o que mudou.' }]);
  const versao = atual.versao + 1;
  const formato = mimeDoArquivo(atual.tipo, arquivo.tipo);
  const url = (await repositorios.editorial.guardarArquivo(id, versao, { ...arquivo, tipo: formato })) ?? '';
  const nova: ArquivoMidia = { ...atual, url, local: !url, formato, tamanhoBytes: arquivo.tamanhoBytes, versao, status: 'ativo' };
  await repositorios.editorial.salvar('midia', id, nova, { acao: 'substituir_arquivo', resumo: `Versão ${versao}: ${resumo}`, autor: autorDe(op), versionarAnterior: { versao: atual.versao, dados: atual } });
  return nova;
}

/** Remove a mídia só quando nenhum conteúdo ativo a usa. Mostra onde ela é usada antes. */
export async function removerMidia(op: Operador | null, id: Id): Promise<void> {
  const base = await obterBaseEditorial(op);
  exigir(op, 'midias', 'excluir');
  const atual = base.midias.find((m) => m.id === id);
  if (!atual) return;
  const ativos = vinculosDaMidia(id, base).filter((v) => v.ativo);
  if (ativos.length) throw new ErroEditorial(`Esta mídia é usada em ${ativos.length} ${ativos.length === 1 ? 'conteúdo ativo' : 'conteúdos ativos'}: ${ativos.map((v) => v.titulo).join('; ')}. Troque o arquivo desses conteúdos ou arquive-os antes de remover.`);
  await gravar(op, 'midia', id, { ...atual, status: 'removido', url: atual.local ? '' : atual.url }, null, 'remover', 'Mídia removida da biblioteca');
}

/* ---------- Categorias, autores e taxonomia ---------- */

export async function salvarCategoria(op: Operador | null, entrada: Categoria): Promise<Categoria> {
  const base = await obterBaseEditorial(op);
  const existente = base.categorias.find((c) => c.id === entrada.id) ?? null;
  exigirSalvar(op, 'categorias', !existente);
  const nome = linhaLimpa(entrada.nome);
  if (nome.length < 3) throw new ErroEditorial('Informe o nome da categoria, com pelo menos 3 letras.', [{ campo: 'nome', texto: 'Informe o nome, com pelo menos 3 letras.' }]);
  const pai = entrada.paiId ? base.categorias.find((c) => c.id === entrada.paiId) : null;
  if (entrada.paiId && (!pai || pai.modulo !== entrada.modulo || pai.paiId !== null || pai.id === entrada.id)) throw new ErroEditorial('A categoria mãe precisa ser uma categoria principal do mesmo módulo.', [{ campo: 'paiId', texto: 'Escolha uma categoria principal do mesmo módulo.' }]);
  if (existente && entrada.paiId && base.categorias.some((c) => c.paiId === existente.id)) throw new ErroEditorial('Esta categoria tem subcategorias e não pode virar subcategoria.', [{ campo: 'paiId', texto: 'Categoria com subcategorias não pode virar subcategoria.' }]);
  const slug = existente?.slug ?? slugDe(nome);
  if (base.categorias.some((c) => c.id !== entrada.id && c.modulo === entrada.modulo && c.slug === slug)) throw new ErroEditorial('Já existe uma categoria com este nome neste módulo.', [{ campo: 'nome', texto: 'Já existe uma categoria com este nome neste módulo.' }]);
  const irmas = base.categorias.filter((c) => c.modulo === entrada.modulo && c.paiId === entrada.paiId && c.id !== entrada.id);
  const categoria: Categoria = { ...entrada, nome, slug, descricao: entrada.descricao ? textoLimpo(entrada.descricao) || null : null, ordem: existente && existente.paiId === entrada.paiId ? existente.ordem : Math.max(0, ...irmas.map((c) => c.ordem)) + 1 };
  await gravar(op, 'categoria', categoria.id, categoria, existente, existente ? 'editar' : 'criar', existente ? `Categoria alterada${existente.ativa !== categoria.ativa ? (categoria.ativa ? ': ativada' : ': desativada') : ''}` : `Categoria ${nome} criada`);
  return categoria;
}

/** Reordena trocando de lugar com a vizinha: controle acessível, sem arrastar. */
export async function moverCategoria(op: Operador | null, id: Id, direcao: -1 | 1): Promise<void> {
  const base = await obterBaseEditorial(op);
  exigirSalvar(op, 'categorias', false);
  const c = base.categorias.find((x) => x.id === id);
  if (!c) return;
  const irmas = base.categorias.filter((x) => x.modulo === c.modulo && x.paiId === c.paiId && !x.arquivada).sort((a, b) => a.ordem - b.ordem);
  const i = irmas.findIndex((x) => x.id === id);
  const vizinha = irmas[i + direcao];
  if (!vizinha) return;
  const nova = irmas.map((x) => (x.id === id ? vizinha : x.id === vizinha.id ? c : x));
  for (const [ordem, x] of nova.entries()) if (x.ordem !== ordem + 1) await gravar(op, 'categoria', x.id, { ...x, ordem: ordem + 1 }, null, 'reordenar', `Posição ${ordem + 1} em ${c.modulo}`);
}

export async function arquivarCategoria(op: Operador | null, id: Id, arquivar: boolean): Promise<void> {
  const base = await obterBaseEditorial(op);
  exigir(op, 'categorias', 'arquivar');
  const c = base.categorias.find((x) => x.id === id);
  if (!c) return;
  if (arquivar && base.categorias.some((x) => x.paiId === id && !x.arquivada)) throw new ErroEditorial('Arquive as subcategorias antes de arquivar a categoria principal.');
  await gravar(op, 'categoria', id, { ...c, arquivada: arquivar, ativa: arquivar ? false : c.ativa }, c, arquivar ? 'arquivar' : 'restaurar', arquivar ? 'Categoria arquivada' : 'Categoria restaurada');
}

export async function excluirCategoria(op: Operador | null, id: Id): Promise<void> {
  const base = await obterBaseEditorial(op);
  exigir(op, 'categorias', 'excluir');
  const vinculos = vinculosDaCategoria(id, base);
  if (vinculos.length) throw new ErroEditorial(`Esta categoria é usada em ${vinculos.length} ${vinculos.length === 1 ? 'registro' : 'registros'}. Mova esses itens para outra categoria ou arquive a categoria.`);
  await repositorios.editorial.remover('categoria', id, { resumo: 'Categoria sem vínculos excluída', autor: autorDe(op) });
}

export async function salvarAutor(op: Operador | null, entrada: Autor): Promise<Autor> {
  const base = await obterBaseEditorial(op);
  const existente = base.autores.find((a) => a.id === entrada.id) ?? null;
  exigirSalvar(op, 'autores', !existente);
  const nome = linhaLimpa(entrada.nome);
  if (nome.length < 3) throw new ErroEditorial('Informe o nome, com pelo menos 3 letras.', [{ campo: 'nome', texto: 'Informe o nome, com pelo menos 3 letras.' }]);
  if (!entrada.papeis?.length) throw new ErroEditorial('Escolha pelo menos um papel.', [{ campo: 'papeis', texto: 'Escolha pelo menos um papel.' }]);
  // Fotografia só com autorização (Fase 2). Aqui, apenas o que já estava cadastrado.
  const autor: Autor = { ...entrada, nome, apresentacao: entrada.apresentacao ? textoLimpo(entrada.apresentacao) || null : null, fotoUrl: existente?.fotoUrl ?? null };
  await gravar(op, 'autor', autor.id, autor, existente, existente ? 'editar' : 'criar', existente ? 'Cadastro alterado' : `${nome} cadastrado`);
  return autor;
}

export async function arquivarAutor(op: Operador | null, id: Id, arquivar: boolean): Promise<void> {
  const base = await obterBaseEditorial(op);
  exigir(op, 'autores', 'arquivar');
  const a = base.autores.find((x) => x.id === id);
  if (!a) return;
  await gravar(op, 'autor', id, { ...a, ativo: !arquivar }, a, arquivar ? 'arquivar' : 'restaurar', arquivar ? 'Fora das novas escolhas; créditos antigos mantidos' : 'Disponível para novas escolhas');
}

export const vinculosDe = { midia: vinculosDaMidia, categoria: vinculosDaCategoria, autor: vinculosDoAutor, conteudo: vinculosDoConteudo };

/* ---------- Hoje, Evangelho e Explorar (áreas do aplicativo) ---------- */

export async function salvarEvangelho(op: Operador | null, entrada: EvangelhoDoDia): Promise<EvangelhoDoDia> {
  const base = await obterBaseEditorial(op);
  exigir(op, 'areas_app', 'editar');
  const existente = base.evangelhos.find((e) => e.data === entrada.data) ?? null;
  const evangelho: EvangelhoDoDia = {
    ...entrada,
    referencia: entrada.referencia ? linhaLimpa(entrada.referencia) || null : null,
    tempoLiturgico: entrada.tempoLiturgico ? linhaLimpa(entrada.tempoLiturgico) || null : null,
    fonte: entrada.fonte ? linhaLimpa(entrada.fonte) || null : null,
    traducao: entrada.traducao ? linhaLimpa(entrada.traducao) || null : null,
    texto: entrada.texto?.map(textoLimpo).filter(Boolean).length ? entrada.texto.map(textoLimpo).filter(Boolean) : null,
    reflexao: entrada.reflexao && entrada.reflexao.texto.map(textoLimpo).filter(Boolean).length ? { autorId: entrada.reflexao.autorId, texto: entrada.reflexao.texto.map(textoLimpo).filter(Boolean) } : null,
  };
  const faltas = faltasDoEvangelho(evangelho, base);
  if (faltas.length) throw new ErroEditorial('Confira as informações do Evangelho.', faltas);
  await gravar(op, 'evangelho', evangelho.data, evangelho, existente, existente ? 'editar' : 'criar', existente ? 'Evangelho alterado' : 'Evangelho cadastrado');
  return evangelho;
}

export async function salvarMensagens(op: Operador | null, lista: string[]): Promise<string[]> {
  const base = await obterBaseEditorial(op);
  exigir(op, 'areas_app', 'editar');
  const limpas = lista.map(linhaLimpa).filter(Boolean);
  if (!limpas.length) throw new ErroEditorial('Mantenha pelo menos uma mensagem de acolhimento.');
  const longa = limpas.findIndex((m) => m.length > 280);
  if (longa >= 0) throw new ErroEditorial(`A mensagem ${longa + 1} passou de 280 caracteres. Mensagens curtas são mais fáceis de ler.`);
  await gravar(op, 'mensagens', 'lista', limpas, base.mensagens, 'editar', `${limpas.length} mensagens de acolhimento`);
  return limpas;
}

/** Áreas do Explorar: texto, ordem e ativação. Destino e estrutura ficam no código (seção 15). */
export async function salvarVitrine(op: Operador | null, vitrine: VitrineExplorar): Promise<void> {
  const base = await obterBaseEditorial(op);
  exigir(op, 'areas_app', 'editar');
  const destinos = new Map(base.vitrine.areas.map((a) => [a.id, a.destino]));
  const existe = (r: { tipo: 'conteudo' | 'jornada'; id: Id }) => (r.tipo === 'conteudo' ? base.conteudos : base.jornadas).some((x) => x.id === r.id);
  const refs = (l: VitrineExplorar['destaques']) => l.filter((r, i) => existe(r) && l.findIndex((x) => x.tipo === r.tipo && x.id === r.id) === i);
  const limpa: VitrineExplorar = {
    areas: vitrine.areas.map((a, i) => {
      const titulo = linhaLimpa(a.titulo);
      if (titulo.length < 3) throw new ErroEditorial(`A área ${i + 1} precisa de um título.`);
      return { ...a, titulo, descricao: linhaLimpa(a.descricao), destino: destinos.get(a.id) ?? a.destino, ordem: i + 1 };
    }),
    destaques: refs(vitrine.destaques),
    recomendados: refs(vitrine.recomendados),
    novidades: refs(vitrine.novidades),
  };
  await gravar(op, 'vitrine', 'lista', limpa, base.vitrine, 'editar', 'Vitrine do Explorar alterada');
}

/** Um áudio por dia no calendário editorial. A escolha individual continua com o motor (PROMPT 11). */
export async function programarAudioDoDia(op: Operador | null, data: DataCivil, conteudoId: Id | null): Promise<void> {
  const base = await obterBaseEditorial(op);
  exigir(op, 'audios_diarios', 'agendar');
  if (conteudoId) {
    const c = base.conteudos.find((x) => x.id === conteudoId);
    if (!c || c.tipoMidia !== 'audio' || !c.espacos.includes('audio_do_dia')) throw new ErroEditorial('Escolha um áudio marcado para o áudio do dia.');
    if (!estaraNoAr(c, data)) throw new ErroEditorial('Este áudio não estará publicado nesta data. Publique ou programe a publicação antes.');
  }
  const lista = [...base.calendarioAudio.filter((p) => p.data !== data), ...(conteudoId ? [{ data, espaco: 'audio_do_dia' as const, conteudoId }] : [])].sort((a, b) => a.data.localeCompare(b.data));
  await gravar(op, 'calendario_audio', 'lista', lista, base.calendarioAudio, conteudoId ? 'programar' : 'retirar_programacao', conteudoId ? `Áudio do dia em ${formatarDataCivil(data)}` : `Programação de ${formatarDataCivil(data)} retirada`);
}

/* ---------- Diário e Planner ---------- */

export function perguntaEmBranco(): PerguntaDiario {
  return { id: novoId(), titulo: null, texto: '', descricao: null, categoriaId: '', modo: 'atemporal', dataReferencia: null, janela: null, jornadaId: null, autorId: null, statusEditorial: 'rascunho', publicarEm: null, planosAutorizados: [], materiais: [], demonstrativo: DEMONSTRATIVO };
}

/**
 * A resposta guarda o texto exibido, então editar a pergunta não altera o que a pessoa
 * respondeu. Mesmo assim, cada alteração preserva a versão anterior.
 */
export async function salvarPergunta(op: Operador | null, entrada: PerguntaDiario): Promise<{ pergunta: PerguntaDiario; faltas: Falta[] }> {
  const base = await obterBaseEditorial(op);
  const existente = base.perguntas.find((p) => p.id === entrada.id) ?? null;
  exigirSalvar(op, 'perguntas_diario', !existente);
  const limpa: PerguntaDiario = {
    ...entrada,
    titulo: entrada.titulo ? linhaLimpa(entrada.titulo) || null : null,
    texto: linhaLimpa(entrada.texto),
    descricao: entrada.descricao ? textoLimpo(entrada.descricao) || null : null,
    dataReferencia: entrada.modo === 'data_especifica' ? entrada.dataReferencia : null,
    janela: entrada.modo === 'tematica' && entrada.janela ? { ...entrada.janela, nome: linhaLimpa(entrada.janela.nome) } : null,
    jornadaId: entrada.modo === 'jornada' ? entrada.jornadaId : null,
    planosAutorizados: existente?.planosAutorizados ?? entrada.planosAutorizados,
  };
  const faltas = faltasDaPergunta(limpa, base);
  const status = statusAoSalvar(existente?.statusEditorial ?? null, faltas.length);
  bloquearSeNecessario(status, existente?.statusEditorial ?? null, faltas);
  const pergunta = { ...limpa, statusEditorial: status, publicarEm: status === 'programado' ? limpa.publicarEm : null };
  await gravar(op, 'pergunta', pergunta.id, pergunta, existente, existente ? 'editar' : 'criar', existente ? 'Pergunta alterada; respostas antigas guardam o texto que a pessoa viu' : 'Pergunta cadastrada');
  return { pergunta, faltas };
}

export async function programarPergunta(op: Operador | null, data: DataCivil, perguntaId: Id | null): Promise<void> {
  const base = await obterBaseEditorial(op);
  exigir(op, 'perguntas_diario', 'agendar');
  if (perguntaId) {
    const p = base.perguntas.find((x) => x.id === perguntaId);
    if (!p) throw new ErroEditorial('Esta pergunta não existe mais.');
    if (!estaraNoAr(p, data)) throw new ErroEditorial('Esta pergunta não estará publicada nesta data. Publique ou programe a publicação antes.');
  }
  const lista = [...base.programacaoPerguntas.filter((p) => p.data !== data), ...(perguntaId ? [{ data, perguntaId }] : [])].sort((a, b) => a.data.localeCompare(b.data));
  await gravar(op, 'programacao_pergunta', 'lista', lista, base.programacaoPerguntas, perguntaId ? 'programar' : 'retirar_programacao', perguntaId ? `Pergunta do dia ${formatarDataCivil(data)}` : `Programação de ${formatarDataCivil(data)} retirada`);
}

export const novaCategoriaPergunta = (nome: string): CategoriaPergunta => ({ id: novoId(), nome });

export async function salvarCategoriaPergunta(op: Operador | null, entrada: CategoriaPergunta): Promise<void> {
  const base = await obterBaseEditorial(op);
  exigir(op, 'perguntas_diario', 'editar');
  const nome = linhaLimpa(entrada.nome);
  if (nome.length < 3) throw new ErroEditorial('Informe o nome da categoria, com pelo menos 3 letras.');
  const existente = base.categoriasPergunta.find((c) => c.id === entrada.id) ?? null;
  await gravar(op, 'categoria_pergunta', entrada.id, { ...entrada, nome }, existente, existente ? 'editar' : 'criar', existente ? 'Categoria de pergunta alterada' : `Categoria de pergunta ${nome} criada`);
}

export function modeloEmBranco(tipo: ModeloPlanner['tipo']): ModeloPlanner {
  return { id: novoId(), tipo, titulo: '', descricao: '', itens: [], categoriaMeta: null, statusEditorial: 'rascunho', publicarEm: null, versao: 1, demonstrativo: DEMONSTRATIVO };
}

/** Mudar itens ou título cria nova versão do modelo. Cópias pessoais já feitas não mudam. */
export async function salvarModelo(op: Operador | null, entrada: ModeloPlanner): Promise<{ modelo: ModeloPlanner; faltas: Falta[] }> {
  const base = await obterBaseEditorial(op);
  const existente = base.modelos.find((m) => m.id === entrada.id) ?? null;
  exigirSalvar(op, 'modelos_planner', !existente);
  const limpo: ModeloPlanner = { ...entrada, titulo: linhaLimpa(entrada.titulo), descricao: textoLimpo(entrada.descricao), itens: entrada.itens.map(linhaLimpa).filter(Boolean), categoriaMeta: entrada.tipo === 'metas' ? entrada.categoriaMeta : null };
  const mudouConteudo = !!existente && (existente.titulo !== limpo.titulo || existente.itens.join('\n') !== limpo.itens.join('\n'));
  const faltas = faltasDoModelo(limpo);
  const status = statusAoSalvar(existente?.statusEditorial ?? null, faltas.length);
  bloquearSeNecessario(status, existente?.statusEditorial ?? null, faltas);
  const modelo = { ...limpo, versao: existente ? existente.versao + (mudouConteudo ? 1 : 0) : 1, statusEditorial: status, publicarEm: status === 'programado' ? limpo.publicarEm : null };
  await gravar(op, 'modelo', modelo.id, modelo, existente, existente ? 'editar' : 'criar', existente ? (mudouConteudo ? `Versão ${modelo.versao}; cópias pessoais já feitas não mudam` : 'Descrição alterada') : 'Modelo cadastrado');
  return { modelo, faltas };
}

export async function salvarCategoriasMeta(op: Operador | null, lista: string[]): Promise<void> {
  const base = await obterBaseEditorial(op);
  exigir(op, 'modelos_planner', 'editar');
  const limpas = [...new Set(lista.map(linhaLimpa).filter(Boolean))];
  if (!limpas.length) throw new ErroEditorial('Mantenha pelo menos uma categoria de metas.');
  await gravar(op, 'categorias_meta', 'lista', limpas, base.categoriasMeta, 'editar', `${limpas.length} categorias de metas`);
}

/* ---------- Institucional ---------- */

export async function salvarCanais(op: Operador | null, canais: CanalSuporte[]): Promise<void> {
  const base = await obterBaseEditorial(op);
  exigir(op, 'institucional', 'editar');
  const limpos = canais.map((c, i) => {
    const rotulo = linhaLimpa(c.rotulo);
    const endereco = c.endereco.trim();
    if (rotulo.length < 3) throw new ErroEditorial(`O canal ${i + 1} precisa de um nome.`);
    if (!enderecoCanalValido(c.tipo, endereco)) throw new ErroEditorial(`O endereço do canal ${rotulo} não está no formato esperado.`);
    return { tipo: c.tipo, rotulo, endereco, horario: c.horario ? linhaLimpa(c.horario) || undefined : undefined };
  });
  await gravar(op, 'canais', 'lista', limpos, base.canaisSuporte, 'editar', `${limpos.length} canais de suporte`);
}

/** Canais oficiais lidos pelo aplicativo (Ajuda com o aplicativo). */
export const listarCanaisSuporte = async () => (await repositorios.editorial.obterBase()).canaisSuporte;

/** Ordem de apresentação das coleções, pela lista na ordem desejada. */
export async function reordenarJornadas(op: Operador | null, ids: Id[]): Promise<void> {
  const base = await obterBaseEditorial(op);
  exigirSalvar(op, 'jornadas', false);
  for (const [i, id] of ids.entries()) {
    const j = base.jornadas.find((x) => x.id === id);
    if (j && j.ordem !== i + 1) await gravar(op, 'jornada', id, { ...j, ordem: i + 1 }, null, 'reordenar', `Posição ${i + 1}`);
  }
}

/* Exportações (seção 22): o que a lista mostra, com as colunas escolhidas e a operação registrada. */

export interface ArquivoExportado {
  nome: string;
  conteudo: string;
  quantidade: number;
}

export const COLUNAS_EXPORTACAO_CONTEUDOS = [
  { chave: 'titulo', titulo: 'Título' },
  { chave: 'tipo', titulo: 'Tipo' },
  { chave: 'modulo', titulo: 'Módulo' },
  { chave: 'categoria', titulo: 'Categoria' },
  { chave: 'autor', titulo: 'Autor' },
  { chave: 'situacao', titulo: 'Situação' },
  { chave: 'programacao', titulo: 'Publicação programada' },
  { chave: 'alteracao', titulo: 'Última alteração' },
] as const;
export type ColunaExportacaoConteudo = (typeof COLUNAS_EXPORTACAO_CONTEUDOS)[number]['chave'];

/** Biblioteca de conteúdos com os mesmos critérios da tela. Só dados editoriais: nenhum dado de assinante. */
export async function exportarConteudos(op: Operador | null, criterios: CriteriosConteudos, colunas: ColunaExportacaoConteudo[], filtros: string, agora: Date = new Date()): Promise<ArquivoExportado> {
  exigir(op, 'conteudos', 'exportar');
  if (colunas.length === 0) throw new ErroAcesso('dados_invalidos');
  const base = await repositorios.editorial.obterBase();
  const lista = filtrarConteudos(base, criterios, agora).sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
  if (lista.length === 0) throw new ErroAcesso('dados_invalidos');
  const materiais = idsDeMateriais(base);
  const categorias = new Map(base.categorias.map((c) => [c.id, c]));
  const autores = new Map(base.autores.map((a) => [a.id, a.nome]));
  const valores: Record<ColunaExportacaoConteudo, (c: Conteudo) => string> = {
    titulo: (c) => c.titulo || 'Sem título',
    tipo: (c) => ROTULO_TIPO[tipoEditorial(c, materiais)],
    modulo: (c) => {
      const k = categorias.get(c.categoriaId);
      return k ? NOME_MODULO[k.modulo] : 'Sem categoria';
    },
    categoria: (c) => categorias.get(c.categoriaId)?.nome ?? 'Sem categoria',
    autor: (c) => autores.get(c.autorId) ?? 'Sem autor',
    situacao: (c) => ROTULO_STATUS[situacaoEditorial(c, agora)],
    programacao: (c) => (situacaoEditorial(c, agora) === 'programado' && c.publicarEm ? formatarDataHora(c.publicarEm) : ''),
    alteracao: (c) => {
      const a = base.atualizacoes[`conteudo:${c.id}`];
      return a ? `${formatarDataHora(a.em)}, ${a.por}` : 'Como na demonstração';
    },
  };
  const escolhidas: ColunaCsv<Conteudo>[] = COLUNAS_EXPORTACAO_CONTEUDOS.filter((c) => colunas.includes(c.chave)).map((c) => ({ chave: c.chave, titulo: c.titulo, valor: valores[c.chave] }));
  const conteudo = gerarCsvTabela(escolhidas, lista);
  await registrarOperacao(op, 'conteudos', 'exportar', { tipo: 'exportacao', id: null, rotulo: 'Biblioteca de conteúdos (CSV)' }, `${lista.length} registros; filtros: ${filtros}; colunas: ${escolhidas.map((c) => c.titulo).join(', ')}`);
  return { nome: `conteudos-365-${dataCivil(agora)}.csv`, conteudo, quantidade: lista.length };
}

export const COLUNAS_EXPORTACAO_PENDENCIAS = [
  { chave: 'gravidade', titulo: 'Gravidade' },
  { chave: 'tipo', titulo: 'Tipo' },
  { chave: 'registro', titulo: 'Registro' },
  { chave: 'detalhe', titulo: 'O que acontece' },
  { chave: 'area', titulo: 'Área' },
] as const;
export type ColunaExportacaoPendencia = (typeof COLUNAS_EXPORTACAO_PENDENCIAS)[number]['chave'];

/** Pendências editoriais calculadas da base, com o filtro da tela. */
export async function exportarPendencias(op: Operador | null, filtro: { tipo: TipoNecessidade | null; area: AreaApp | null }, colunas: ColunaExportacaoPendencia[], filtros: string, agora: Date = new Date()): Promise<ArquivoExportado> {
  exigir(op, 'editorial', 'exportar');
  if (colunas.length === 0) throw new ErroAcesso('dados_invalidos');
  const base = await repositorios.editorial.obterBase();
  const lista = calcularNecessidades(base, agora).filter((n) => (!filtro.tipo || n.tipo === filtro.tipo) && (!filtro.area || n.area === filtro.area));
  if (lista.length === 0) throw new ErroAcesso('dados_invalidos');
  const valores: Record<ColunaExportacaoPendencia, (n: Necessidade) => string> = {
    gravidade: (n) => ROTULO_GRAVIDADE[n.gravidade],
    tipo: (n) => ROTULO_NECESSIDADE[n.tipo],
    registro: (n) => n.titulo,
    detalhe: (n) => n.detalhe,
    area: (n) => AREAS_APP[n.area].nome,
  };
  const escolhidas: ColunaCsv<Necessidade>[] = COLUNAS_EXPORTACAO_PENDENCIAS.filter((c) => colunas.includes(c.chave)).map((c) => ({ chave: c.chave, titulo: c.titulo, valor: valores[c.chave] }));
  const conteudo = gerarCsvTabela(escolhidas, lista);
  await registrarOperacao(op, 'editorial', 'exportar', { tipo: 'exportacao', id: null, rotulo: 'Pendências editoriais (CSV)' }, `${lista.length} registros; filtros: ${filtros}; colunas: ${escolhidas.map((c) => c.titulo).join(', ')}`);
  return { nome: `pendencias-editoriais-365-${dataCivil(agora)}.csv`, conteudo, quantidade: lista.length };
}
