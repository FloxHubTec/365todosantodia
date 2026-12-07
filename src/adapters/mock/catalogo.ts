/**
 * Catálogo de planos e vínculos de planos no acervo (PROMPT 09, seções 18 a 20). Uma só
 * fonte para o aplicativo e a administração: o que a equipe muda aqui aparece em "Planos" e
 * na liberação dos conteúdos do assinante. Fase 1: neste aparelho. Fase 2: servidor.
 */
import * as acervo from '@/mocks/conteudos';
import * as dados from '@/mocks/dados';
import { criarRepositorioLocal } from '@/storage/repositorioLocal';
import type { Conteudo, Id, ItemVinculavel, Jornada, Plano, PlanoCatalogo } from '@/types';
import { ErroAcesso } from '@/types/erros';
import { aplicarVersaoFutura, camposComerciaisAlterados, validarPlano } from '@/utils/planos';
import type { PlanosRepository } from '../contratos';
import { esperar } from './latencia';

const planosLocais = criarRepositorioLocal<PlanoCatalogo>('demo_planos', { sincronizar: false });
/** Planos autorizados de cada item do acervo, quando a equipe muda o vínculo. */
const vinculosLocais = criarRepositorioLocal<{ tipo: 'conteudo' | 'jornada'; planosAutorizados: Id[] }>('demo_vinculos_planos', { sincronizar: false });

/** Itens cuja definição comercial ainda não foi aprovada (Fortemente e Retiro Quaresmal, PD-136). */
const PREFIXOS_BLOQUEADOS = ['jor-fortemente', 'cont-fortemente', 'jor-retiro-quaresmal'];
const bloqueado = (id: string) => PREFIXOS_BLOQUEADOS.some((p) => id.startsWith(p));

const semente = (p: Plano): PlanoCatalogo => ({ atual: { ...p, vigenteDesde: p.vigenteDesde ?? '2026-01-01T03:00:00.000Z' }, futura: null, versoes: [] });

/**
 * Leituras em memória, refeitas a cada gravação: o catálogo é lido em quase toda tela. O cache
 * acompanha a instância do IndexedDB (os testes trocam a base entre um caso e outro). Outra aba
 * vê a mudança ao recarregar; na Fase 2 o servidor é a fonte.
 */
function memorizar<T>(ler: () => Promise<T>, padrao: T) {
  let fabrica: unknown = null;
  let valor: Promise<T> | null = null;
  return {
    obter(): Promise<T> {
      if (!valor || fabrica !== globalThis.indexedDB) {
        fabrica = globalThis.indexedDB;
        valor = ler().catch(() => padrao); // Sem IndexedDB: segue com os dados de demonstração.
      }
      return valor;
    },
    invalidar() {
      valor = null;
    },
  };
}

const locaisPlanos = memorizar(async () => new Map((await planosLocais.listar()).map((r) => [r.id, r.dados])), new Map<string, PlanoCatalogo>());
const locaisVinculos = memorizar(async () => new Map((await vinculosLocais.listar()).map((r) => [r.id, r.dados.planosAutorizados])), new Map<string, Id[]>());

const lerLocais = () => locaisPlanos.obter();

async function gravarPlano(id: string, registro: PlanoCatalogo) {
  try {
    await planosLocais.salvar(id, registro);
  } finally {
    locaisPlanos.invalidar();
  }
}

/** Catálogo completo, com versões futuras já aplicadas quando a data chegou. */
export async function carregarCatalogo(agora: Date = new Date()): Promise<PlanoCatalogo[]> {
  const locais = await lerLocais();
  const ids = [...new Set([...dados.planos.map((p) => p.id), ...locais.keys()])];
  return ids.flatMap((id) => {
    const local = locais.get(id);
    const base = local ?? dados.planos.map(semente).find((r) => r.atual.id === id);
    return base ? [aplicarVersaoFutura(base, agora)] : [];
  });
}

export const planosAtuais = async () => (await carregarCatalogo()).map((r) => r.atual);

export async function planoAtual(id: string): Promise<Plano | null> {
  return (await carregarCatalogo()).find((r) => r.atual.id === id)?.atual ?? null;
}

/* Vínculos no acervo */

const lerVinculos = () => locaisVinculos.obter();

/** Acervo com os planos autorizados atualizados pela equipe. Única fonte da elegibilidade. */
export async function acervoComVinculos(): Promise<{ conteudos: Conteudo[]; jornadas: Jornada[] }> {
  const vinculos = await lerVinculos();
  if (vinculos.size === 0) return { conteudos: acervo.conteudos, jornadas: acervo.jornadas };
  const aplicar = <T extends Conteudo | Jornada>(item: T): T => {
    const planos = vinculos.get(item.id);
    return planos ? { ...item, planosAutorizados: planos } : item;
  };
  return { conteudos: acervo.conteudos.map(aplicar), jornadas: acervo.jornadas.map(aplicar) };
}

const FORMATO_JORNADA: Record<Jornada['tipo'], string> = { serie: 'Série', curso: 'Curso', treinamento: 'Treinamento', travessia: 'Travessia', retiro: 'Retiro' };
const FORMATO_CONTEUDO: Partial<Record<Conteudo['tipoMidia'], string>> = { audio: 'Áudio', video: 'Vídeo', texto: 'Leitura', pdf: 'E-book', exercicio: 'Exercício' };

export const planosMock: PlanosRepository = {
  listar: async () => esperar(await planosAtuais()),
  listarCatalogo: async () => esperar(await carregarCatalogo()),
  obterCatalogo: async (id) => esperar((await carregarCatalogo()).find((r) => r.atual.id === id) ?? null),

  async salvar(plano, { aPartirDe, alteradaPor }) {
    const catalogo = await carregarCatalogo();
    const erros = validarPlano(plano, catalogo.map((r) => r.atual));
    if (Object.keys(erros).length > 0) throw new ErroAcesso('dados_invalidos');
    const agora = new Date();
    const existente = catalogo.find((r) => r.atual.id === plano.id);
    if (!existente) {
      const novo: PlanoCatalogo = { atual: { ...plano, versao: 1, ilustrativo: true, vigenteDesde: agora.toISOString() }, futura: null, versoes: [] };
      await gravarPlano(plano.id, novo);
      return esperar(novo);
    }
    const mudouCondicao = camposComerciaisAlterados(existente.atual, plano).length > 0;
    let resultado: PlanoCatalogo;
    if (!mudouCondicao) {
      // Texto, nome e situação comercial não criam versão: as condições continuam as mesmas.
      resultado = { ...existente, atual: { ...existente.atual, ...plano, versao: existente.atual.versao, vigenteDesde: existente.atual.vigenteDesde } };
    } else if (aPartirDe && Date.parse(aPartirDe) > agora.getTime()) {
      resultado = { ...existente, futura: { plano: { ...plano, versao: existente.atual.versao + 1, ilustrativo: true }, aPartirDe, alteradaPor } };
    } else {
      const anterior = { versao: existente.atual.versao, plano: existente.atual, vigenteDesde: existente.atual.vigenteDesde ?? agora.toISOString(), vigenteAte: agora.toISOString(), alteradaPor };
      resultado = { atual: { ...plano, versao: existente.atual.versao + 1, ilustrativo: true, vigenteDesde: agora.toISOString() }, futura: null, versoes: [anterior, ...existente.versoes] };
    }
    await gravarPlano(plano.id, resultado);
    return esperar(resultado);
  },

  async descartarVersaoFutura(id) {
    const registro = (await carregarCatalogo()).find((r) => r.atual.id === id);
    if (!registro) throw new ErroAcesso('desconhecido');
    await gravarPlano(id, { ...registro, futura: null });
  },

  async listarItensVinculaveis() {
    const { conteudos, jornadas } = await acervoComVinculos();
    const emColecao = new Set(jornadas.flatMap((j) => j.etapas.flatMap((e) => e.conteudoIds)));
    const itens: ItemVinculavel[] = [
      ...jornadas
        .filter((j) => j.statusEditorial !== 'arquivado')
        .map((j) => ({ id: j.id, tipo: 'jornada' as const, titulo: j.titulo, formato: FORMATO_JORNADA[j.tipo], planosAutorizados: j.planosAutorizados, programado: j.liberacao.modo !== 'imediata', bloqueado: bloqueado(j.id) })),
      ...conteudos
        .filter((c) => c.statusEditorial !== 'arquivado' && (!emColecao.has(c.id) || c.planosAutorizados.length > 0 || c.tipoMidia === 'pdf'))
        .map((c) => ({ id: c.id, tipo: 'conteudo' as const, titulo: c.titulo, formato: FORMATO_CONTEUDO[c.tipoMidia] ?? 'Conteúdo', planosAutorizados: c.planosAutorizados, programado: c.classificacaoTemporal === 'sazonal', bloqueado: bloqueado(c.id) })),
    ];
    return esperar(itens.sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR')));
  },

  async definirPlanosDoItem(item, planoIds) {
    if (bloqueado(item.id)) throw new ErroAcesso('sem_permissao');
    const planos = await planosAtuais();
    const validos = planoIds.filter((id) => planos.some((p) => p.id === id));
    try {
      await vinculosLocais.salvar(item.id, { tipo: item.tipo, planosAutorizados: [...new Set(validos)] });
    } finally {
      locaisVinculos.invalidar();
    }
    await esperar(undefined);
  },
};
