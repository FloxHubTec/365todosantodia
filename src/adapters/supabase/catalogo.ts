/**
 * Catálogo real no Supabase (Fase 2, Etapa 4).
 *
 * Implementa ConteudosRepository e CategoriasRepository com os mesmos contratos
 * das telas. A RLS decide o que cada conta pode ler; a regra de publicação é
 * aplicada também aqui, porque a equipe vê rascunhos no banco.
 *
 * A busca reaproveita a função pura `buscarNoAcervo` (sem dados fictícios), para
 * manter exatamente o mesmo resultado da demonstração.
 */
import type {
  ArquivoMidia,
  Autor,
  Biblioteca,
  Categoria,
  Conteudo,
  EspacoDistribuicao,
  EtapaJornada,
  EtapaRoteiro,
  EvangelhoDoDia,
  JanelaSazonal,
  Jornada,
  Legenda,
  ModuloJornada,
  TipoPratica,
  VitrineExplorar,
} from '@/types';
import { ErroAcesso } from '@/types/erros';
import { visivelAoAssinante } from '@/utils/publicacao';
import type {
  CategoriasRepository,
  ConteudosRepository,
  FiltroConteudos,
  FiltroJornadas,
  OpcoesVisibilidade,
} from '../contratos';
import { clienteConsulta } from '@/lib/consulta';
import { buscarNoAcervo } from '../mock/motorBusca';
import { clienteSupabase } from './cliente';
import { chamarServidor } from './servidor';

/** Leitura única do acervo: a tela Hoje e o Explorar pedem as mesmas listas várias vezes seguidas. */
const lembrar = <T>(nome: string, buscar: () => Promise<T>) => (): Promise<T> => clienteConsulta.fetchQuery({ queryKey: ['acervo', nome], queryFn: buscar });

function agrupar(linhas: unknown[], chave: string, valor: string): Map<string, string[]> {
  const mapa = new Map<string, string[]>();
  for (const item of linhas as Array<Record<string, unknown>>) {
    const k = String(item[chave]);
    const lista = mapa.get(k) ?? [];
    lista.push(String(item[valor]));
    mapa.set(k, lista);
  }
  return mapa;
}

function conferir(resultados: Array<{ error: unknown }>): void {
  for (const resultado of resultados) {
    if (resultado.error) throw new ErroAcesso('conexao', { cause: resultado.error });
  }
}

const visivel = <T extends { statusEditorial: Conteudo['statusEditorial']; publicarEm: string | null }>(item: T, opcoes?: OpcoesVisibilidade): boolean =>
  opcoes?.incluirNaoPublicados ? item.statusEditorial !== 'arquivado' : visivelAoAssinante(item);


function evangelhoDeLinha(linha: Record<string, unknown>): EvangelhoDoDia {
  return {
    data: linha.data as string,
    tempoLiturgico: (linha.tempo_liturgico as string | null) ?? null,
    referencia: (linha.referencia as string | null) ?? null,
    texto: (linha.texto as string[] | null) ?? null,
    fonte: (linha.fonte as string | null) ?? null,
    traducao: (linha.traducao as string | null) ?? null,
    reflexao: (linha.reflexao as EvangelhoDoDia['reflexao']) ?? null,
    audioConteudoId: (linha.audio_conteudo_id as string | null) ?? null,
    autorId: (linha.autor_id as string | null) ?? null,
    demonstrativo: Boolean(linha.demonstrativo),
  };
}
export const carregarCategorias = lembrar('categorias', buscarCategorias);
export const carregarAutores = lembrar('autores', buscarAutores);
const carregarConteudos = lembrar('conteudos', buscarConteudosDoBanco);
const carregarJornadas = lembrar('jornadas', buscarJornadas);

async function buscarCategorias(): Promise<Categoria[]> {
  const { data, error } = await clienteSupabase.from('categorias').select('*').order('ordem');
  if (error) throw new ErroAcesso('conexao', { cause: error });
  return (data ?? []).map((r) => ({
    id: r.id as string,
    modulo: r.modulo as Categoria['modulo'],
    nome: r.nome as string,
    slug: r.slug as string,
    descricao: (r.descricao as string | null) ?? null,
    icone: (r.icone as string | null) ?? null,
    imagemUrl: (r.imagem_url as string | null) ?? null,
    paiId: (r.pai_id as string | null) ?? null,
    ordem: Number(r.ordem ?? 0),
    ativa: Boolean(r.ativa),
    arquivada: Boolean(r.arquivada),
  }));
}

async function buscarAutores(): Promise<Autor[]> {
  const { data, error } = await clienteSupabase.from('autores').select('*').order('nome');
  if (error) throw new ErroAcesso('conexao', { cause: error });
  return (data ?? []).map((r) => ({
    id: r.id as string,
    nome: r.nome as string,
    fotoUrl: (r.foto_url as string | null) ?? null,
    apresentacao: (r.bio as string | null) ?? null,
    papeis: ((r.papeis as string[] | null) ?? ['autor']) as Autor['papeis'],
    ativo: Boolean(r.ativo),
  }));
}

async function buscarConteudosDoBanco(): Promise<Conteudo[]> {
  const cliente = clienteSupabase;
  const [conteudos, midias, secundarias, planos, materiais, legendas] = await Promise.all([
    cliente.from('conteudos').select('*'),
    cliente.from('midias').select('*'),
    cliente.from('conteudo_categorias_secundarias').select('*'),
    cliente.from('conteudo_planos').select('*'),
    cliente.from('conteudo_materiais').select('*'),
    cliente.from('legendas').select('*'),
  ]);
  conferir([conteudos, midias, secundarias, planos, materiais, legendas]);

  const midiaPorId = new Map((midias.data ?? []).map((m) => [m.id as string, m]));
  const secundariasPorConteudo = agrupar(secundarias.data ?? [], 'conteudo_id', 'categoria_id');
  const planosPorConteudo = agrupar(planos.data ?? [], 'conteudo_id', 'plano_id');
  const materiaisPorConteudo = agrupar(materiais.data ?? [], 'conteudo_id', 'material_id');

  const legendasPorMidia = new Map<string, Legenda[]>();
  for (const linha of legendas.data ?? []) {
    const midiaId = linha.midia_id as string;
    const lista = legendasPorMidia.get(midiaId) ?? [];
    lista.push({ idioma: linha.idioma as string, rotulo: linha.rotulo as string, midiaId, url: linha.url as string });
    legendasPorMidia.set(midiaId, lista);
  }

  return (conteudos.data ?? []).map((r) => {
    const midia = r.midia_id ? midiaPorId.get(r.midia_id as string) : null;
    const capa = r.capa_midia_id ? midiaPorId.get(r.capa_midia_id as string) : null;
    const id = r.id as string;
    return {
      id,
      titulo: r.titulo as string,
      autorId: (r.autor_id as string | null) ?? '',
      descricao: r.descricao as string,
      categoriaId: (r.categoria_id as string | null) ?? '',
      categoriasSecundarias: secundariasPorConteudo.get(id) ?? [],
      palavrasChave: (r.palavras_chave as string[] | null) ?? [],
      tipoMidia: r.tipo_midia as Conteudo['tipoMidia'],
      midiaId: (r.midia_id as string | null) ?? null,
      arquivoUrl: (r.arquivo_url as string | null) ?? (midia?.url as string | undefined) ?? null,
      formato: (r.formato as string | null) ?? (midia?.formato as string | undefined) ?? null,
      tamanhoBytes: (r.tamanho_bytes as number | null) ?? (midia?.tamanho_bytes as number | undefined) ?? null,
      paginas: (r.paginas as number | null) ?? (midia?.paginas as number | undefined) ?? null,
      legendas: r.midia_id ? (legendasPorMidia.get(r.midia_id as string) ?? []) : [],
      capaUrl: (r.capa_url as string | null) ?? (capa?.url as string | undefined) ?? null,
      capaMidiaId: (r.capa_midia_id as string | null) ?? null,
      duracaoSegundos: (r.duracao_segundos as number | null) ?? (midia?.duracao_segundos as number | undefined) ?? null,
      texto: (r.texto as string[] | null) ?? null,
      fonte: (r.fonte as string | null) ?? null,
      roteiro: (r.roteiro as EtapaRoteiro[] | null) ?? null,
      checklist: (r.checklist as string[] | null) ?? null,
      pratica: (r.pratica as TipoPratica | null) ?? null,
      materiais: materiaisPorConteudo.get(id) ?? [],
      bibliotecas: ((r.bibliotecas as string[] | null) ?? []) as Biblioteca[],
      somenteEmColecao: Boolean(r.somente_em_colecao),
      dataProducao: (r.data_producao as string | null) ?? '',
      dataPublicacao: (r.data_publicacao as string | null) ?? '',
      classificacaoTemporal: r.classificacao_temporal as Conteudo['classificacaoTemporal'],
      dataEspecifica: (r.data_especifica as string | null) ?? null,
      janela: (r.janela as JanelaSazonal | null) ?? null,
      reutilizavel: Boolean(r.reutilizavel),
      espacos: ((r.espacos as string[] | null) ?? []) as EspacoDistribuicao[],
      statusEditorial: r.status_editorial as Conteudo['statusEditorial'],
      derivadoDe: (r.derivado_de as string | null) ?? null,
      publicarEm: (r.publicar_em as string | null) ?? null,
      planosAutorizados: planosPorConteudo.get(id) ?? [],
      permiteDownload: Boolean(r.permite_download),
      validadeAte: (r.validade_ate as string | null) ?? null,
      indisponivel: Boolean(r.indisponivel),
      demonstrativo: Boolean(r.demonstrativo),
    };
  });
}

async function buscarJornadas(): Promise<Jornada[]> {
  const cliente = clienteSupabase;
  const [jornadas, modulos, etapas, conteudosDaEtapa, materiaisDaEtapa, planosDaJornada, planosDaEtapa, materiaisDaJornada] =
    await Promise.all([
      cliente.from('jornadas').select('*'),
      cliente.from('jornada_modulos').select('*'),
      cliente.from('jornada_etapas').select('*'),
      cliente.from('etapa_conteudos').select('*'),
      cliente.from('etapa_materiais').select('*'),
      cliente.from('jornada_planos').select('*'),
      cliente.from('etapa_planos').select('*'),
      cliente.from('jornada_materiais').select('*'),
    ]);
  conferir([jornadas, modulos, etapas, conteudosDaEtapa, materiaisDaEtapa, planosDaJornada, planosDaEtapa, materiaisDaJornada]);

  const modulosPorJornada = new Map<string, Array<Record<string, unknown>>>();
  for (const m of (modulos.data ?? []) as Array<Record<string, unknown>>) {
    const chave = String(m.jornada_id);
    modulosPorJornada.set(chave, [...(modulosPorJornada.get(chave) ?? []), m]);
  }
  const conteudosPorEtapa = agrupar(conteudosDaEtapa.data ?? [], 'etapa_id', 'conteudo_id');
  const materiaisPorEtapa = agrupar(materiaisDaEtapa.data ?? [], 'etapa_id', 'material_id');
  const planosPorJornada = agrupar(planosDaJornada.data ?? [], 'jornada_id', 'plano_id');
  const planosPorEtapa = agrupar(planosDaEtapa.data ?? [], 'etapa_id', 'plano_id');
  const materiaisPorJornada = agrupar(materiaisDaJornada.data ?? [], 'jornada_id', 'material_id');

  const etapasPorJornada = new Map<string, EtapaJornada[]>();
  for (const e of etapas.data ?? []) {
    const etapa: EtapaJornada = {
      id: e.id as string,
      numero: Number(e.numero),
      titulo: e.titulo as string,
      descricao: (e.descricao as string | null) ?? null,
      moduloId: (e.modulo_id as string | null) ?? null,
      texto: (e.texto as string[] | null) ?? null,
      conteudoIds: conteudosPorEtapa.get(e.id as string) ?? [],
      pergunta: (e.pergunta as string | null) ?? null,
      materiais: materiaisPorEtapa.get(e.id as string) ?? [],
      liberaEm: (e.libera_em as string | null) ?? null,
      planosAutorizados: planosPorEtapa.get(e.id as string) ?? [],
      permiteAnotacoes: Boolean(e.permite_anotacoes),
    };
    const chave = String(e.jornada_id);
    etapasPorJornada.set(chave, [...(etapasPorJornada.get(chave) ?? []), etapa]);
  }

  return (jornadas.data ?? []).map((j) => {
    const modulosDaJornada: ModuloJornada[] = (modulosPorJornada.get(j.id as string) ?? [])
      .sort((a, b) => Number(a.ordem) - Number(b.ordem))
      .map((m) => ({ id: String(m.id), titulo: String(m.titulo), descricao: (m.descricao as string | null) ?? null }));
    return {
      id: j.id as string,
      tipo: j.tipo as Jornada['tipo'],
      modulo: j.modulo as Jornada['modulo'],
      slug: j.slug as string,
      titulo: j.titulo as string,
      subtitulo: (j.subtitulo as string | null) ?? null,
      descricao: j.descricao as string,
      finalidade: j.finalidade as string,
      autorId: (j.autor_id as string | null) ?? '',
      apresentadorId: (j.apresentador_id as string | null) ?? null,
      categoriaId: (j.categoria_id as string | null) ?? null,
      capaUrl: (j.capa_url as string | null) ?? null,
      capaMidiaId: (j.capa_midia_id as string | null) ?? null,
      duracaoDias: (j.duracao_dias as number | null) ?? null,
      duracaoEstimadaMinutos: (j.duracao_estimada_minutos as number | null) ?? null,
      modulos: modulosDaJornada,
      etapas: (etapasPorJornada.get(j.id as string) ?? []).sort((a, b) => a.numero - b.numero),
      materiais: materiaisPorJornada.get(j.id as string) ?? [],
      liberacao: {
        modo: j.liberacao_modo as Jornada['liberacao']['modo'],
        inicioColetivo: (j.inicio_coletivo as string | null) ?? null,
      },
      palavrasChave: (j.palavras_chave as string[] | null) ?? [],
      planosAutorizados: planosPorJornada.get(j.id as string) ?? [],
      janela: (j.janela as JanelaSazonal | null) ?? null,
      edicao: (j.edicao as string | null) ?? null,
      acessoAposPeriodo: Boolean(j.acesso_apos_periodo),
      statusEditorial: j.status_editorial as Jornada['statusEditorial'],
      publicarEm: (j.publicar_em as string | null) ?? null,
      ordem: Number(j.ordem ?? 0),
      demonstrativo: Boolean(j.demonstrativo),
    };
  });
}

function filtrarConteudos(lista: Conteudo[], filtro: FiltroConteudos, categorias: Categoria[]): Conteudo[] {
  const categoriasDoModulo = filtro.modulo ? new Set(categorias.filter((c) => c.modulo === filtro.modulo).map((c) => c.id)) : null;
  const areas = (c: Conteudo) => [c.categoriaId, ...c.categoriasSecundarias];
  return lista
    .filter((c) => visivel(c, filtro))
    .filter((c) => (filtro.ids ? filtro.ids.includes(c.id) : !c.somenteEmColecao))
    .filter((c) => !categoriasDoModulo || areas(c).some((id) => categoriasDoModulo.has(id)))
    .filter((c) => !filtro.categoriaId || areas(c).includes(filtro.categoriaId))
    .filter((c) => !filtro.biblioteca || c.bibliotecas.includes(filtro.biblioteca));
}

export const conteudosSupabase: ConteudosRepository = {
  async listar(filtro) {
    const [conteudos, categorias] = await Promise.all([carregarConteudos(), carregarCategorias()]);
    return filtrarConteudos(conteudos, filtro, categorias).sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
  },

  async obter(id, opcoes) {
    const lista = await carregarConteudos();
    return lista.find((c) => c.id === id && visivel(c, opcoes)) ?? null;
  },

  listarAutores: carregarAutores,

  async listarJornadas(filtro: FiltroJornadas = {}) {
    return (await carregarJornadas())
      .filter((j) => visivel(j, filtro))
      .filter((j) => !filtro.modulo || j.modulo === filtro.modulo)
      .filter((j) => !filtro.tipos || filtro.tipos.includes(j.tipo))
      .sort((a, b) => a.ordem - b.ordem);
  },

  async obterJornada(slug, opcoes) {
    return (await carregarJornadas()).find((j) => j.slug === slug && visivel(j, opcoes)) ?? null;
  },

  async obterEtapa(etapaId, opcoes) {
    for (const jornada of await carregarJornadas()) {
      if (!visivel(jornada, opcoes)) continue;
      const etapa = jornada.etapas.find((e) => e.id === etapaId);
      if (etapa) return { jornada, etapa };
    }
    return null;
  },

  async obterVitrine(): Promise<VitrineExplorar> {
    const cliente = clienteSupabase;
    const [areas, itens, conteudos, jornadas] = await Promise.all([
      cliente.from('areas_explorar').select('*').order('ordem'),
      cliente.from('vitrine_itens').select('*').order('ordem'),
      carregarConteudos(),
      carregarJornadas(),
    ]);
    conferir([areas, itens]);
    const idsConteudos = new Set(conteudos.filter((c) => visivel(c)).map((c) => c.id));
    const idsJornadas = new Set(jornadas.filter((j) => visivel(j)).map((j) => j.id));
    const referencia = (r: Record<string, unknown>) => ({
      tipo: r.tipo as 'conteudo' | 'jornada',
      id: r.item_id as string,
    });
    const secoes = (secao: string) =>
      (itens.data ?? [])
        .filter((r) => r.secao === secao)
        .map(referencia)
        .filter((r) => (r.tipo === 'conteudo' ? idsConteudos.has(r.id) : idsJornadas.has(r.id)));

    return {
      areas: (areas.data ?? [])
        .filter((a) => Boolean(a.ativa))
        .sort((a, b) => Number(a.ordem) - Number(b.ordem))
        .map((a) => ({
          id: a.id as string,
          titulo: a.titulo as string,
          descricao: a.descricao as string,
          icone: a.icone as string,
          destino: a.destino as string,
          ordem: Number(a.ordem),
          ativa: Boolean(a.ativa),
        })),
      destaques: secoes('destaques'),
      recomendados: secoes('recomendados'),
      novidades: secoes('novidades'),
    };
  },

  async buscar(consulta) {
    const [conteudos, jornadas, categorias, autores] = await Promise.all([
      carregarConteudos(),
      carregarJornadas(),
      carregarCategorias(),
      carregarAutores(),
    ]);
    return buscarNoAcervo(
      {
        conteudos: conteudos.filter((c) => visivel(c)),
        jornadas: jornadas.filter((j) => visivel(j)),
        categorias: categorias.filter((c) => c.ativa),
        autores,
      },
      consulta,
    );
  },

  async listarMidias(): Promise<ArquivoMidia[]> {
    const { data, error } = await clienteSupabase.from('midias').select('*').order('nome');
    if (error) throw new ErroAcesso('conexao', { cause: error });
    return (data ?? []).map((m) => ({
      id: m.id as string,
      tipo: m.tipo as ArquivoMidia['tipo'],
      nome: m.nome as string,
      formato: m.formato as string,
      tamanhoBytes: (m.tamanho_bytes as number | null) ?? null,
      duracaoSegundos: (m.duracao_segundos as number | null) ?? null,
      paginas: (m.paginas as number | null) ?? null,
      url: m.url as string,
      origem: m.origem as string,
      direitos: m.direitos as string,
      versao: Number(m.versao ?? 1),
      status: m.status as ArquivoMidia['status'],
      permiteDownload: Boolean(m.permite_download),
      autor: (m.autor as string | null) ?? null,
      cadastradoEm: (m.cadastrado_em as string | null) ?? null,
      local: false,
    }));
  },

  async obterEvangelho(data) {
    const { data: linha, error } = await clienteSupabase.from('evangelhos').select('*').eq('data', data).maybeSingle();
    if (error) throw new ErroAcesso('conexao', { cause: error });
    return linha ? evangelhoDeLinha(linha) : null;
  },

  async listarHomilias(ate) {
    const { data: linhas, error } = await clienteSupabase.from('evangelhos').select('*').lte('data', ate).not('reflexao', 'is', null).order('data', { ascending: false }).limit(120);
    if (error) throw new ErroAcesso('conexao', { cause: error });
    return (linhas ?? []).filter((l) => new Date(`${l.data as string}T12:00:00Z`).getUTCDay() === 0).map(evangelhoDeLinha);
  },

  async obterMensagemDoDia(data) {
    const { data: linhas, error } = await clienteSupabase.from('mensagens_acolhimento').select('texto').order('ordem');
    if (error) throw new ErroAcesso('conexao', { cause: error });
    if (!linhas?.length) return null;
    const dia = Math.floor(Date.parse(`${data}T00:00:00Z`) / 86_400_000);
    return (linhas[dia % linhas.length]?.texto as string | undefined) ?? null;
  },

  urlDoArquivo: (conteudoId) =>
    chamarServidor<{ url: string; expiraEmSegundos: number }>(clienteSupabase, '/api/midias/url-assinada', { conteudoId }),
};

export const categoriasSupabase: CategoriasRepository = {
  async listar(modulo) {
    return (await carregarCategorias()).filter((c) => c.ativa && !c.arquivada && (!modulo || c.modulo === modulo));
  },
};
