/**
 * Escrita administrativa privilegiada.
 *
 * O navegador nunca recebe a chave de serviço: envia a intenção e o servidor
 * confere a permissão, valida a entidade e grava nas tabelas reais. Assim o que
 * a equipe salva aparece também para o assinante, e não só numa cópia paralela.
 */
import { clienteServidor } from './clienteServidor';
import { ErroApi } from './erros';

type Dados = Record<string, unknown>;

const texto = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const textoObrigatorio = (v: unknown): string => {
  const t = texto(v);
  if (!t) throw new ErroApi('DADOS_INVALIDOS', 'Faltam informações obrigatórias.');
  return t;
};
const lista = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length > 0) : []);
const numero = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const booleano = (v: unknown): boolean => v === true;
const objetos = (v: unknown): Dados[] => (Array.isArray(v) ? v.filter((x): x is Dados => !!x && typeof x === 'object' && !Array.isArray(x)) : []);
const registro = (v: unknown): Dados => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Dados) : {});

function conferir(error: unknown, mensagem = 'Não foi possível salvar agora.'): void {
  if (error) throw new ErroApi('INTERNO', mensagem, { causa: error });
}

async function gravarLinha(tabela: string, linha: Dados): Promise<void> {
  const { error } = await clienteServidor().from(tabela).upsert(linha);
  conferir(error);
}

async function gravarLinhas(tabela: string, linhas: Dados[]): Promise<void> {
  if (!linhas.length) return;
  const { error } = await clienteServidor().from(tabela).upsert(linhas);
  conferir(error);
}

async function excluir(tabela: string, coluna: string, valor: string): Promise<void> {
  const { error } = await clienteServidor().from(tabela).delete().eq(coluna, valor);
  conferir(error);
}

/** Substitui os vínculos de um item: apaga os antigos e grava os atuais. */
async function substituir(tabela: string, coluna: string, id: string, linhas: Dados[]): Promise<void> {
  await excluir(tabela, coluna, id);
  await gravarLinhas(tabela, linhas);
}

/** Apaga as linhas da tabela que pertencem ao item e não estão mais na lista. */
async function removerNaoListados(tabela: string, coluna: string, id: string, manter: string[]): Promise<void> {
  const { data, error } = await clienteServidor().from(tabela).select('id').eq(coluna, id);
  conferir(error);
  const sobraram = (data ?? []).map((l) => l.id as string).filter((chave) => !manter.includes(chave));
  for (const chave of sobraram) await excluir(tabela, 'id', chave);
}

/* -------------------------------------------------------------------------
 * Catálogo editorial
 * ---------------------------------------------------------------------- */

async function salvarConteudo(c: Dados): Promise<void> {
  const id = textoObrigatorio(c.id);
  await gravarLinha('conteudos', {
    id,
    titulo: texto(c.titulo) ?? '',
    autor_id: texto(c.autorId),
    descricao: typeof c.descricao === 'string' ? c.descricao : '',
    categoria_id: texto(c.categoriaId),
    palavras_chave: lista(c.palavrasChave),
    tipo_midia: texto(c.tipoMidia) ?? 'texto',
    midia_id: texto(c.midiaId),
    arquivo_url: texto(c.arquivoUrl),
    formato: texto(c.formato),
    tamanho_bytes: numero(c.tamanhoBytes),
    paginas: numero(c.paginas),
    capa_midia_id: texto(c.capaMidiaId),
    capa_url: texto(c.capaUrl),
    duracao_segundos: numero(c.duracaoSegundos),
    texto: Array.isArray(c.texto) ? c.texto : null,
    fonte: texto(c.fonte),
    roteiro: Array.isArray(c.roteiro) ? c.roteiro : null,
    checklist: Array.isArray(c.checklist) ? c.checklist : null,
    pratica: texto(c.pratica),
    bibliotecas: lista(c.bibliotecas),
    somente_em_colecao: booleano(c.somenteEmColecao),
    data_producao: texto(c.dataProducao),
    data_publicacao: texto(c.dataPublicacao),
    classificacao_temporal: texto(c.classificacaoTemporal) ?? 'atemporal',
    data_especifica: texto(c.dataEspecifica),
    janela: c.janela && typeof c.janela === 'object' ? c.janela : null,
    reutilizavel: c.reutilizavel !== false,
    espacos: lista(c.espacos),
    status_editorial: texto(c.statusEditorial) ?? 'rascunho',
    derivado_de: texto(c.derivadoDe),
    publicar_em: texto(c.publicarEm),
    permite_download: booleano(c.permiteDownload),
    validade_ate: texto(c.validadeAte),
    indisponivel: booleano(c.indisponivel),
    demonstrativo: booleano(c.demonstrativo),
  });
  await substituir('conteudo_categorias_secundarias', 'conteudo_id', id, lista(c.categoriasSecundarias).map((categoria_id) => ({ conteudo_id: id, categoria_id })));
  await substituir('conteudo_materiais', 'conteudo_id', id, lista(c.materiais).filter((material_id) => material_id !== id).map((material_id) => ({ conteudo_id: id, material_id })));
  if (Array.isArray(c.planosAutorizados)) {
    await substituir('conteudo_planos', 'conteudo_id', id, lista(c.planosAutorizados).map((plano_id) => ({ conteudo_id: id, plano_id })));
  }
}

async function salvarJornada(j: Dados): Promise<void> {
  const id = textoObrigatorio(j.id);
  const liberacao = registro(j.liberacao);
  await gravarLinha('jornadas', {
    id,
    tipo: texto(j.tipo) ?? 'curso',
    modulo: texto(j.modulo) ?? 'escola',
    slug: textoObrigatorio(j.slug),
    titulo: textoObrigatorio(j.titulo),
    subtitulo: texto(j.subtitulo),
    descricao: typeof j.descricao === 'string' ? j.descricao : '',
    finalidade: typeof j.finalidade === 'string' ? j.finalidade : '',
    autor_id: texto(j.autorId),
    apresentador_id: texto(j.apresentadorId),
    categoria_id: texto(j.categoriaId),
    capa_url: texto(j.capaUrl),
    capa_midia_id: texto(j.capaMidiaId),
    duracao_dias: numero(j.duracaoDias),
    duracao_estimada_minutos: numero(j.duracaoEstimadaMinutos),
    liberacao_modo: texto(liberacao.modo) ?? 'imediata',
    inicio_coletivo: texto(liberacao.inicioColetivo),
    janela: j.janela && typeof j.janela === 'object' ? j.janela : null,
    edicao: texto(j.edicao),
    acesso_apos_periodo: j.acessoAposPeriodo !== false,
    palavras_chave: lista(j.palavrasChave),
    status_editorial: texto(j.statusEditorial) ?? 'rascunho',
    publicar_em: texto(j.publicarEm),
    ordem: numero(j.ordem) ?? 0,
    demonstrativo: booleano(j.demonstrativo),
  });

  const modulos = objetos(j.modulos);
  await gravarLinhas('jornada_modulos', modulos.map((m, i) => ({ id: textoObrigatorio(m.id), jornada_id: id, titulo: texto(m.titulo) ?? '', descricao: texto(m.descricao), ordem: i + 1 })));
  await removerNaoListados('jornada_modulos', 'jornada_id', id, modulos.map((m) => String(m.id)));

  const etapas = objetos(j.etapas);
  for (const e of etapas) {
    const etapaId = textoObrigatorio(e.id);
    await gravarLinha('jornada_etapas', {
      id: etapaId,
      jornada_id: id,
      modulo_id: texto(e.moduloId),
      numero: numero(e.numero) ?? 1,
      titulo: texto(e.titulo) ?? '',
      descricao: texto(e.descricao),
      texto: Array.isArray(e.texto) ? e.texto : null,
      pergunta: texto(e.pergunta),
      libera_em: texto(e.liberaEm),
      permite_anotacoes: booleano(e.permiteAnotacoes),
    });
    await substituir('etapa_conteudos', 'etapa_id', etapaId, lista(e.conteudoIds).map((conteudo_id) => ({ etapa_id: etapaId, conteudo_id })));
    await substituir('etapa_materiais', 'etapa_id', etapaId, lista(e.materiais).map((material_id) => ({ etapa_id: etapaId, material_id })));
    await substituir('etapa_planos', 'etapa_id', etapaId, lista(e.planosAutorizados).map((plano_id) => ({ etapa_id: etapaId, plano_id })));
  }
  await removerNaoListados('jornada_etapas', 'jornada_id', id, etapas.map((e) => String(e.id)));

  await substituir('jornada_planos', 'jornada_id', id, lista(j.planosAutorizados).map((plano_id) => ({ jornada_id: id, plano_id })));
}

async function salvarMidia(m: Dados): Promise<void> {
  const id = textoObrigatorio(m.id);
  await gravarLinha('midias', {
    id,
    tipo: texto(m.tipo) ?? 'audio',
    nome: texto(m.nome) ?? 'Arquivo',
    formato: texto(m.formato) ?? 'application/octet-stream',
    tamanho_bytes: numero(m.tamanhoBytes),
    duracao_segundos: numero(m.duracaoSegundos),
    paginas: numero(m.paginas),
    url: texto(m.url) ?? '',
    origem: texto(m.origem) ?? '',
    direitos: texto(m.direitos) ?? '',
    autor: texto(m.autor),
    versao: numero(m.versao) ?? 1,
    status: texto(m.status) ?? 'ativo',
    permite_download: booleano(m.permiteDownload),
  });
  const legendas = objetos(m.legendas);
  await substituir('legendas', 'midia_id', id, legendas.map((l) => ({ midia_id: id, idioma: textoObrigatorio(l.idioma), rotulo: texto(l.rotulo) ?? '', url: texto(l.url) ?? '' })));
}

async function salvarCategoria(c: Dados): Promise<void> {
  const id = textoObrigatorio(c.id);
  await gravarLinha('categorias', {
    id,
    modulo: texto(c.modulo) ?? 'explorar',
    nome: textoObrigatorio(c.nome),
    slug: texto(c.slug) ?? String(c.nome).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    descricao: texto(c.descricao),
    icone: texto(c.icone),
    imagem_url: texto(c.imagemUrl),
    pai_id: texto(c.paiId),
    ordem: numero(c.ordem) ?? 0,
    ativa: c.ativa !== false,
    arquivada: booleano(c.arquivada),
  });
}

async function salvarAutor(a: Dados): Promise<void> {
  await gravarLinha('autores', {
    id: textoObrigatorio(a.id),
    nome: textoObrigatorio(a.nome),
    foto_url: texto(a.fotoUrl),
    bio: texto(a.apresentacao),
    papeis: lista(a.papeis).length ? lista(a.papeis) : ['autor'],
    ativo: a.ativo !== false,
  });
}

async function salvarEvangelho(e: Dados): Promise<void> {
  await gravarLinha('evangelhos', {
    data: textoObrigatorio(e.data),
    tempo_liturgico: texto(e.tempoLiturgico),
    referencia: texto(e.referencia),
    texto: Array.isArray(e.texto) ? e.texto : null,
    fonte: texto(e.fonte),
    traducao: texto(e.traducao),
    reflexao: e.reflexao && typeof e.reflexao === 'object' ? e.reflexao : null,
    audio_conteudo_id: texto(e.audioConteudoId),
    autor_id: texto(e.autorId),
    demonstrativo: booleano(e.demonstrativo),
  });
}

async function salvarVitrine(v: Dados): Promise<void> {
  const areas = objetos(v.areas);
  for (const [i, a] of areas.entries()) {
    await gravarLinha('areas_explorar', {
      id: textoObrigatorio(a.id),
      titulo: textoObrigatorio(a.titulo),
      descricao: typeof a.descricao === 'string' ? a.descricao : '',
      icone: texto(a.icone) ?? '',
      destino: textoObrigatorio(a.destino),
      ordem: i + 1,
      ativa: a.ativa !== false,
    });
  }
  const { data: existentes } = await clienteServidor().from('areas_explorar').select('id');
  for (const linha of existentes ?? []) {
    if (!areas.some((a) => a.id === linha.id)) await excluir('areas_explorar', 'id', linha.id as string);
  }

  const { error: erroItens } = await clienteServidor().from('vitrine_itens').delete().in('secao', ['destaques', 'recomendados', 'novidades']);
  conferir(erroItens);
  const itens: Dados[] = [];
  for (const secao of ['destaques', 'recomendados', 'novidades'] as const) {
    for (const [i, r] of objetos(v[secao] ?? []).entries()) {
      itens.push({ secao, tipo: texto(r.tipo) ?? 'conteudo', item_id: textoObrigatorio(r.id), ordem: i + 1 });
    }
  }
  await gravarLinhas('vitrine_itens', itens);
}

/* -------------------------------------------------------------------------
 * Conteúdo administrativo genérico (dados_administrativos)
 * ---------------------------------------------------------------------- */

async function salvarColecao(modulo: string, colecao: string, dados: Dados | unknown[]): Promise<void> {
  // Listas inteiras (mensagens, canais, calendário) ficam num único registro "lista".
  const registroId = Array.isArray(dados) ? 'lista' : (texto((dados as Dados).id) ?? 'lista');
  await gravarLinha('dados_administrativos', { modulo, colecao, registro_id: registroId, dados });
}

async function removerColecao(modulo: string, colecao: string, id: string): Promise<void> {
  const { error } = await clienteServidor().from('dados_administrativos').delete().eq('modulo', modulo).eq('colecao', colecao).eq('registro_id', id);
  conferir(error);
}

/**
 * Mensagens do dia: a lista do painel fica guardada como as demais e também
 * substitui a tabela que o aplicativo lê (mensagens_acolhimento), na mesma ordem.
 */
async function salvarMensagens(dados: Dados | unknown[]): Promise<void> {
  const textos = (Array.isArray(dados) ? dados : [])
    .map((t) => (typeof t === 'string' ? t.trim() : ''))
    .filter(Boolean);
  if (textos.some((t) => t.length > 280)) throw new ErroApi('DADOS_INVALIDOS', 'Cada mensagem pode ter até 280 caracteres.');
  await salvarColecao('editorial', 'mensagens', textos);
  const { error } = await clienteServidor().from('mensagens_acolhimento').delete().gte('ordem', 0);
  conferir(error);
  await gravarLinhas('mensagens_acolhimento', textos.map((texto, i) => ({ ordem: i + 1, texto })));
}

/* -------------------------------------------------------------------------
 * Entidades
 * ---------------------------------------------------------------------- */

export type EntidadeEditorial =
  | 'conteudo'
  | 'jornada'
  | 'midia'
  | 'categoria'
  | 'autor'
  | 'evangelho'
  | 'vitrine'
  | 'mensagens'
  | 'canais'
  | 'calendario_audio'
  | 'pergunta'
  | 'categoria_pergunta'
  | 'modelo'
  | 'categorias_meta'
  | 'programacao_pergunta';

const SALVAR: Record<EntidadeEditorial, (d: Dados) => Promise<void>> = {
  conteudo: salvarConteudo,
  jornada: salvarJornada,
  midia: salvarMidia,
  categoria: salvarCategoria,
  autor: salvarAutor,
  evangelho: salvarEvangelho,
  vitrine: salvarVitrine,
  mensagens: salvarMensagens,
  canais: (d) => salvarColecao('editorial', 'canais', d),
  calendario_audio: (d) => salvarColecao('editorial', 'calendario_audio', d),
  pergunta: (d) => salvarColecao('editorial', 'pergunta', d),
  categoria_pergunta: (d) => salvarColecao('editorial', 'categoria_pergunta', d),
  modelo: (d) => salvarColecao('editorial', 'modelo', d),
  categorias_meta: (d) => salvarColecao('editorial', 'categorias_meta', d),
  programacao_pergunta: (d) => salvarColecao('editorial', 'programacao_pergunta', d),
};

/** Módulo e ação exigidos por entidade, iguais aos do serviço editorial. */
const PERMISSAO: Record<EntidadeEditorial, [string, string]> = {
  conteudo: ['conteudos', 'editar'],
  jornada: ['jornadas', 'editar'],
  midia: ['midias', 'editar'],
  categoria: ['categorias', 'editar'],
  autor: ['autores', 'editar'],
  evangelho: ['areas_app', 'editar'],
  vitrine: ['areas_app', 'editar'],
  mensagens: ['areas_app', 'editar'],
  canais: ['institucional', 'editar'],
  calendario_audio: ['audios_diarios', 'agendar'],
  pergunta: ['perguntas_diario', 'editar'],
  categoria_pergunta: ['perguntas_diario', 'editar'],
  modelo: ['modelos_planner', 'editar'],
  categorias_meta: ['modelos_planner', 'editar'],
  programacao_pergunta: ['perguntas_diario', 'agendar'],
};

export const ENTIDADES_EDITORIAIS = Object.keys(SALVAR) as EntidadeEditorial[];

export function permissaoDaEntidade(entidade: string): [string, string] | null {
  return PERMISSAO[entidade as EntidadeEditorial] ?? null;
}

export async function salvarEntidade(entidade: string, dados: Dados): Promise<void> {
  const salvar = SALVAR[entidade as EntidadeEditorial];
  if (!salvar) throw new ErroApi('DADOS_INVALIDOS', 'Entidade desconhecida.');
  await salvar(dados);
}

/** Histórico editorial: a alteração e a versão anterior, com o mesmo formato do mock. */
export async function salvarHistoricoEditorial(alteracao: Dados, versaoAnterior?: Dados): Promise<void> {
  await salvarColecao('editorial', 'alteracoes', alteracao);
  if (versaoAnterior) await salvarColecao('editorial', 'versoes', versaoAnterior);
}

/** Entidades que passam por publicação e a tabela própria de cada uma, quando existe. */
const PUBLICAVEIS: Record<string, 'conteudos' | 'jornadas' | null> = { conteudo: 'conteudos', jornada: 'jornadas', pergunta: null, modelo: null };
const JA_FOI_AO_AR = ['publicado', 'programado', 'despublicado'];

export const passaPorPublicacao = (entidade: string): boolean => Object.hasOwn(PUBLICAVEIS, entidade);

/**
 * Apagar o que já foi ao ar é definitivo e exclusivo do ADM Master, e só vale para
 * conteúdos e jornadas. Perguntas e modelos publicados continuam só podendo ser arquivados.
 */
export async function exigirExclusaoPermitida(entidade: string, id: string, master: boolean): Promise<void> {
  if (!passaPorPublicacao(entidade)) return;
  const tabela = PUBLICAVEIS[entidade];
  if (tabela && master) return;
  const cliente = clienteServidor();
  let status: unknown;
  if (tabela) {
    const { data, error } = await cliente.from(tabela).select('status_editorial').eq('id', id).maybeSingle();
    conferir(error);
    status = data?.status_editorial;
  } else {
    const { data, error } = await cliente.from('dados_administrativos').select('dados').eq('modulo', 'editorial').eq('colecao', entidade).eq('registro_id', id).maybeSingle();
    conferir(error);
    status = (data?.dados as Dados | undefined)?.statusEditorial;
  }
  const { data: versoes, error } = await cliente
    .from('dados_administrativos')
    .select('registro_id')
    .eq('modulo', 'editorial')
    .eq('colecao', 'versoes')
    .eq('dados->>tipo', entidade)
    .eq('dados->>itemId', id)
    .in('dados->dados->>statusEditorial', JA_FOI_AO_AR)
    .limit(1);
  conferir(error);
  if (JA_FOI_AO_AR.includes(String(status)) || versoes?.length) {
    throw new ErroApi('SEM_PERMISSAO', tabela ? 'Este item já foi publicado. Só o ADM Master pode excluir; você pode arquivar.' : 'Este item já foi publicado. Arquive em vez de excluir.');
  }
}

export async function removerEntidade(entidade: string, id: string): Promise<void> {
  switch (entidade) {
    case 'conteudo':
      return excluir('conteudos', 'id', id);
    case 'jornada':
      return excluir('jornadas', 'id', id);
    case 'midia': {
      const { error } = await clienteServidor().from('midias').update({ status: 'removido' }).eq('id', id);
      conferir(error);
      return;
    }
    case 'categoria':
      return excluir('categorias', 'id', id);
    case 'autor':
      return excluir('autores', 'id', id);
    case 'evangelho':
      return excluir('evangelhos', 'data', id);
    case 'pergunta':
    case 'categoria_pergunta':
    case 'modelo':
      return removerColecao('editorial', entidade, id);
    default:
      throw new ErroApi('DADOS_INVALIDOS', 'Esta entidade não pode ser removida.');
  }
}
