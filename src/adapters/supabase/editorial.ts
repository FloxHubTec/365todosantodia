/** Base editorial real: tabelas do catálogo mais o conteúdo administrativo, com escrita pelo servidor. */
import type {
  AlteracaoEditorial,
  ArquivoEnviado,
  BaseEditorial,
  CanalSuporte,
  EvangelhoDoDia,
  ProgramacaoAudio,
  ProgramacaoPergunta,
  TipoItemEditorial,
  VersaoEditorial,
} from '@/types';
import type { EditorialRepository } from '../contratos';
import { clienteSupabase, listarAdmin, uuid } from './auxiliares';
import { carregarAutores, carregarCategorias, conteudosSupabase } from './catalogo';
import { chamarServidor, enviarArquivo } from './servidor';

/** Item único de uma coleção administrativa (a lista é guardada como um só registro). */
async function itemUnico<T>(colecao: string, padrao: T): Promise<T> {
  const lista = await listarAdmin<T>('editorial', colecao);
  return lista.at(-1) ?? padrao;
}

async function carregarEvangelhos(): Promise<EvangelhoDoDia[]> {
  const { data, error } = await clienteSupabase.from('evangelhos').select('*').order('data');
  if (error) throw new Error('Não foi possível carregar o Evangelho.');
  return (data ?? []).map((r) => ({
    data: r.data as string,
    tempoLiturgico: (r.tempo_liturgico as string | null) ?? null,
    referencia: (r.referencia as string | null) ?? null,
    texto: (r.texto as string[] | null) ?? null,
    fonte: (r.fonte as string | null) ?? null,
    traducao: (r.traducao as string | null) ?? null,
    reflexao: (r.reflexao as EvangelhoDoDia['reflexao']) ?? null,
    audioConteudoId: (r.audio_conteudo_id as string | null) ?? null,
    autorId: (r.autor_id as string | null) ?? null,
    demonstrativo: Boolean(r.demonstrativo),
  }));
}

async function base(): Promise<BaseEditorial> {
  const [conteudos, jornadas, midias, categorias, autores, evangelhos, vitrine, mensagens, perguntas, categoriasPergunta, programacaoPerguntas, modelos, categoriasMeta, calendarioAudio, canaisSuporte, alteracoes] =
    await Promise.all([
      conteudosSupabase.listar({ incluirNaoPublicados: true }),
      conteudosSupabase.listarJornadas({ incluirNaoPublicados: true }),
      conteudosSupabase.listarMidias(),
      carregarCategorias(),
      carregarAutores(),
      carregarEvangelhos(),
      conteudosSupabase.obterVitrine(),
      itemUnico<string[]>('mensagens', []),
      listarAdmin<BaseEditorial['perguntas'][number]>('editorial', 'pergunta'),
      listarAdmin<BaseEditorial['categoriasPergunta'][number]>('editorial', 'categoria_pergunta'),
      itemUnico<ProgramacaoPergunta[]>('programacao_pergunta', []),
      listarAdmin<BaseEditorial['modelos'][number]>('editorial', 'modelo'),
      itemUnico<string[]>('categorias_meta', []),
      itemUnico<ProgramacaoAudio[]>('calendario_audio', []),
      itemUnico<CanalSuporte[]>('canais', []),
      listarAdmin<AlteracaoEditorial>('editorial', 'alteracoes'),
    ]);

  const atualizacoes: BaseEditorial['atualizacoes'] = {};
  for (const a of alteracoes) atualizacoes[`${a.tipo}:${a.itemId}`] = { em: a.em, por: a.autor.nome };

  return {
    conteudos,
    jornadas,
    categorias,
    autores,
    midias,
    evangelhos,
    mensagens,
    perguntas,
    categoriasPergunta,
    programacaoPerguntas,
    modelos,
    categoriasMeta,
    vitrine,
    calendarioAudio,
    canaisSuporte,
    atualizacoes,
  };
}

export const editorialSupabase: EditorialRepository = {
  obterBase: base,
  async salvar(tipo, id, dados, alteracao) {
    const registro: AlteracaoEditorial = {
      id: uuid(),
      em: new Date().toISOString(),
      tipo,
      itemId: id,
      acao: alteracao.acao,
      resumo: alteracao.resumo,
      autor: alteracao.autor,
      versao: alteracao.versionarAnterior?.versao ?? null,
    };
    const versaoAnterior = alteracao.versionarAnterior
      ? { id: uuid(), tipo, itemId: id, versao: alteracao.versionarAnterior.versao, dados: alteracao.versionarAnterior.dados }
      : undefined;
    await chamarServidor(clienteSupabase, '/api/escrita', {
      entidade: tipo,
      dados,
      historico: { alteracao: registro, versaoAnterior },
    });
  },
  async remover(tipo, id, alteracao) {
    const registro: AlteracaoEditorial = {
      id: uuid(),
      em: new Date().toISOString(),
      tipo,
      itemId: id,
      acao: 'remover',
      resumo: alteracao.resumo,
      autor: alteracao.autor,
      versao: null,
    };
    await chamarServidor(clienteSupabase, '/api/escrita', { entidade: tipo, remover: true, id, historico: { alteracao: registro } });
  },
  async guardarArquivo(midiaId, versao, arquivo: ArquivoEnviado) {
    const { caminho } = await enviarArquivo(clienteSupabase, '/api/midias/upload', arquivo, {
      midiaId,
      versao: String(versao),
    });
    return caminho;
  },
  listarVersoes: async (tipo, id) =>
    (await listarAdmin<{ itemId: string; tipo: TipoItemEditorial } & VersaoEditorial<unknown>>('editorial', 'versoes')).filter((v) => v.tipo === tipo && v.itemId === id),
  listarAlteracoes: async (filtro) => {
    const linhas = await listarAdmin<AlteracaoEditorial>('editorial', 'alteracoes');
    return filtro?.tipo ? linhas.filter((a) => a.tipo === filtro.tipo) : linhas;
  },
};

export const tiposEditoriais = (): TipoItemEditorial[] => ['conteudo', 'jornada', 'categoria', 'autor', 'midia', 'evangelho', 'mensagens'];
