/**
 * Base editorial compartilhada (PROMPT 10). Sementes de demonstração mais o que a equipe
 * gravou neste aparelho, numa só leitura para o aplicativo, a Administração 365 e o ADM Master.
 * Nada é duplicado: o mesmo id, o mesmo arquivo e o mesmo registro em todos os ambientes.
 * Fase 1: IndexedDB, fora da fila de sincronização (dados de demonstração). Fase 2: servidor.
 */
import { CANAIS_SUPORTE } from '@/config/suporte';
import * as acervo from '@/mocks/conteudos';
import * as pessoal from '@/mocks/pessoal';
import { criarRepositorioLocal } from '@/storage/repositorioLocal';
import type { AlteracaoEditorial, ArquivoEnviado, ArquivoMidia, AutorEditorial, BaseEditorial, Conteudo, TipoItemEditorial, VersaoEditorial } from '@/types';
import type { EditorialRepository } from '../contratos';
import { esperar } from './latencia';
import { memorizar } from './memoria';

interface ItemGravado {
  tipo: TipoItemEditorial;
  dados: unknown;
  em: string;
  por: string;
}

const itens = criarRepositorioLocal<ItemGravado>('editorial_itens', { sincronizar: false });
const versoes = criarRepositorioLocal<VersaoEditorial<unknown> & { tipo: TipoItemEditorial; itemId: string }>('editorial_versoes', { sincronizar: false });
const alteracoes = criarRepositorioLocal<AlteracaoEditorial>('editorial_alteracoes', { sincronizar: false });
/** O arquivo em si: só neste aparelho. Fase 2: armazenamento remoto com validação no servidor. */
const arquivos = criarRepositorioLocal<ArquivoEnviado>('editorial_arquivos', { sincronizar: false });

/** Listas únicas (mensagens, programações, vitrine, canais) usam esta chave. */
export const ITEM_UNICO = 'lista';
const chaveItem = (tipo: TipoItemEditorial, id: string) => `${tipo}:${id}`;

function sementes(): BaseEditorial {
  return {
    conteudos: acervo.conteudos,
    jornadas: acervo.jornadas,
    categorias: acervo.categoriasConteudo,
    autores: acervo.autores,
    midias: acervo.midias,
    evangelhos: acervo.evangelhos,
    mensagens: acervo.mensagensAcolhimento,
    perguntas: pessoal.perguntasDiario,
    categoriasPergunta: pessoal.categoriasPergunta,
    programacaoPerguntas: pessoal.programacaoPerguntas,
    modelos: pessoal.modelosPlanner,
    categoriasMeta: pessoal.categoriasMeta,
    vitrine: acervo.vitrineExplorar,
    calendarioAudio: acervo.calendarioEditorial,
    canaisSuporte: CANAIS_SUPORTE,
    atualizacoes: {},
  };
}

/** Substitui as sementes pelo que foi gravado e acrescenta o que foi criado. */
function mesclar<T>(lista: T[], idDe: (t: T) => string, tipo: TipoItemEditorial, gravados: Map<string, ItemGravado>): T[] {
  const prefixo = `${tipo}:`;
  const ids = new Set(lista.map(idDe));
  const resultado: T[] = [];
  for (const s of lista) {
    const g = gravados.get(chaveItem(tipo, idDe(s)));
    // `dados: null` marca a exclusão de um item da semente.
    if (g && g.dados === null) continue;
    resultado.push((g?.dados as T | undefined) ?? s);
  }
  for (const [k, v] of gravados) if (k.startsWith(prefixo) && !ids.has(k.slice(prefixo.length)) && v.dados !== null) resultado.push(v.dados as T);
  return resultado;
}

const unico = <T,>(gravados: Map<string, ItemGravado>, tipo: TipoItemEditorial, padrao: T): T => (gravados.get(chaveItem(tipo, ITEM_UNICO))?.dados as T | undefined) ?? padrao;

/** Endereços temporários dos arquivos enviados, um por versão, enquanto a página estiver aberta. */
const enderecos = new Map<string, string>();
async function enderecoLocal(m: ArquivoMidia): Promise<string> {
  const chave = `${m.id}:${m.versao}`;
  const pronto = enderecos.get(chave);
  if (pronto) return pronto;
  const registro = await arquivos.obter(chave);
  if (!registro || typeof URL.createObjectURL !== 'function') return '';
  const url = URL.createObjectURL(new Blob([registro.dados.conteudo], { type: registro.dados.tipo }));
  enderecos.set(chave, url);
  return url;
}

/** O conteúdo aponta para a mídia pelo id: endereço, formato e tamanho vêm sempre da mídia atual. */
const enderecoDa = (id: string, midias: Map<string, ArquivoMidia>) => {
  const m = midias.get(id);
  return m && m.status !== 'removido' ? m.url || null : null;
};
function resolverMidia(entrada: Conteudo, midias: Map<string, ArquivoMidia>): Conteudo {
  let c = entrada;
  if (c.capaMidiaId) c = { ...c, capaUrl: enderecoDa(c.capaMidiaId, midias) };
  if (c.legendas.some((l) => midias.get(l.midiaId)?.local)) c = { ...c, legendas: c.legendas.map((l) => ({ ...l, url: enderecoDa(l.midiaId, midias) ?? '' })) };
  if (!c.midiaId) return c;
  const m = midias.get(c.midiaId);
  if (!m || m.status === 'removido') return { ...c, arquivoUrl: null };
  return { ...c, arquivoUrl: m.url || null, formato: m.formato, tamanhoBytes: m.tamanhoBytes, duracaoSegundos: c.duracaoSegundos ?? m.duracaoSegundos, paginas: m.paginas ?? c.paginas };
}

async function lerBase(): Promise<BaseEditorial> {
  const s = sementes();
  const gravados = new Map((await itens.listar()).map((r) => [r.id, r.dados]));
  if (gravados.size === 0) return s;
  const midiasBase = mesclar(s.midias, (m) => m.id, 'midia', gravados);
  const midias = await Promise.all(midiasBase.map(async (m) => (m.local ? { ...m, url: await enderecoLocal(m) } : m)));
  const porId = new Map(midias.map((m) => [m.id, m]));
  const atualizacoes: BaseEditorial['atualizacoes'] = {};
  for (const [k, v] of gravados) atualizacoes[k] = { em: v.em, por: v.por };
  return {
    conteudos: mesclar(s.conteudos, (c) => c.id, 'conteudo', gravados).map((c) => resolverMidia(c, porId)),
    jornadas: mesclar(s.jornadas, (j) => j.id, 'jornada', gravados).map((j) => (j.capaMidiaId ? { ...j, capaUrl: enderecoDa(j.capaMidiaId, porId) } : j)),
    categorias: mesclar(s.categorias, (c) => c.id, 'categoria', gravados),
    autores: mesclar(s.autores, (a) => a.id, 'autor', gravados),
    midias,
    evangelhos: mesclar(s.evangelhos, (e) => e.data, 'evangelho', gravados).sort((a, b) => a.data.localeCompare(b.data)),
    mensagens: unico(gravados, 'mensagens', s.mensagens),
    perguntas: mesclar(s.perguntas, (p) => p.id, 'pergunta', gravados),
    categoriasPergunta: mesclar(s.categoriasPergunta, (c) => c.id, 'categoria_pergunta', gravados),
    programacaoPerguntas: unico(gravados, 'programacao_pergunta', s.programacaoPerguntas),
    modelos: mesclar(s.modelos, (m) => m.id, 'modelo', gravados),
    categoriasMeta: unico(gravados, 'categorias_meta', s.categoriasMeta),
    vitrine: unico(gravados, 'vitrine', s.vitrine),
    calendarioAudio: unico(gravados, 'calendario_audio', s.calendarioAudio),
    canaisSuporte: unico(gravados, 'canais', s.canaisSuporte),
    atualizacoes,
  };
}

const memoria = memorizar(lerBase, async () => sementes());

/** Leitura única para todos os adaptadores do acervo (conteúdos, diário, planner, catálogo). */
export const baseEditorial = () => memoria.obter();

export const editorialMock: EditorialRepository = {
  obterBase: async () => esperar(await baseEditorial()),

  async salvar(tipo, id, dados, { acao, resumo, autor, versionarAnterior }) {
    const chave = chaveItem(tipo, id);
    const agora = new Date().toISOString();
    let versao: number | null = null;
    if (versionarAnterior) {
      const anterior = versionarAnterior.dados;
      versao = versionarAnterior.versao + 1;
      await versoes.salvar(`${chave}:${versionarAnterior.versao}`, { tipo, itemId: id, versao: versionarAnterior.versao, em: agora, autorNome: autor.nome, resumo, dados: anterior });
    }
    try {
      await itens.salvar(chave, { tipo, dados, em: agora, por: autor.nome });
    } finally {
      memoria.invalidar();
    }
    await registrar({ tipo, itemId: id, acao, resumo, autor, versao });
    await esperar(undefined);
  },

  async remover(tipo, id, { resumo, autor }) {
    const chave = chaveItem(tipo, id);
    try {
      await itens.salvar(chave, { tipo, dados: null, em: new Date().toISOString(), por: autor.nome });
    } finally {
      memoria.invalidar();
    }
    await registrar({ tipo, itemId: id, acao: 'excluir', resumo, autor, versao: null });
  },

  async guardarArquivo(midiaId, versao, arquivo) {
    await arquivos.salvar(`${midiaId}:${versao}`, arquivo);
    // A demonstração resolve o endereço local ao ler a base.
    return null;
  },

  listarVersoes: async (tipo, id) =>
    esperar(
      (await versoes.listar())
        .map((r) => r.dados)
        .filter((v) => v.tipo === tipo && v.itemId === id)
        .sort((a, b) => b.versao - a.versao),
    ),

  listarAlteracoes: async (filtro = {}) =>
    esperar(
      (await alteracoes.listar())
        .map((r) => r.dados)
        .filter((a) => (!filtro.tipo || a.tipo === filtro.tipo) && (!filtro.itemId || a.itemId === filtro.itemId))
        .sort((a, b) => b.em.localeCompare(a.em)),
    ),
};

async function registrar(a: { tipo: TipoItemEditorial; itemId: string; acao: string; resumo: string; autor: AutorEditorial; versao: number | null }) {
  const id = crypto.randomUUID();
  await alteracoes.salvar(id, { id, em: new Date().toISOString(), ...a });
}
