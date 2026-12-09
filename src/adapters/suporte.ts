/**
 * Sessão de suporte do ADM Master (PROMPT 14, seções 10 a 14). A sessão abre as telas reais num
 * quadro com `?suporte=<id>` e só vale depois que a sessão da conta confirma: conta ADM Master,
 * sessão de suporte registrada, vigente e aberta por essa mesma conta. Enquanto ativa:
 * - diário, rascunhos, planner, registros emocionais, anotações e práticas não saem do repositório
 *   (a restrição está na origem, não só na tela);
 * - nada de uso é gravado (progresso, favoritos, participação, distribuição do dia, downloads);
 * - qualquer outra gravação local é recusada como "somente leitura", exceto os registros da
 *   própria sessão na auditoria.
 * Ocultar na interface não é segurança: na Fase 2 o servidor emite um acesso de leitura com escopo.
 */
import { definirBloqueioDeEscrita } from '@/storage/repositorioLocal';
import type { SessaoSuporte } from '@/types';
import { ErroEditorial } from '@/types/erros';
import type { ColecaoPessoal, Repositorios } from './contratos';
import { COLECOES_DA_SESSAO_DE_SUPORTE } from './mock/governanca';

function emQuadro(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/** Identificador pedido pela URL. Não ativa nada sozinho: falta a sessão confirmar. */
export function pedidoDeSuporteNaUrl(): string | null {
  if (typeof window === 'undefined' || !emQuadro()) return null;
  return new URLSearchParams(window.location.search).get('suporte') || null;
}

let pedido: string | null = pedidoDeSuporteNaUrl();
let confirmada: SessaoSuporte | null = null;

export const pedidoDeSuporte = () => pedido;
export const suporteAtivo = () => confirmada !== null;
export const sessaoDeSuporteAtiva = () => confirmada;

/** Chamado pela sessão da conta depois de conferir quem pediu e se a sessão vale. */
export function confirmarSuporte(sessao: SessaoSuporte | null) {
  confirmada = sessao && pedido === sessao.id ? sessao : null;
  definirBloqueioDeEscrita(confirmada ? (colecao) => !COLECOES_DA_SESSAO_DE_SUPORTE.includes(colecao) : null);
  return confirmada;
}

/** Apenas para testes automatizados. */
export function simularPedidoDeSuporte(id: string | null) {
  pedido = id;
  confirmarSuporte(null);
}

const NADA_GRAVADO = 'Na sessão de suporte nada é baixado nem gravado em nome desta conta.';
const semGravar = async () => undefined;

/** Registros íntimos: na sessão de suporte a lista chega vazia e nada é gravado. */
function colecaoPrivada<T extends { id: string }>(c: ColecaoPessoal<T>): ColecaoPessoal<T> {
  return {
    listar: async (a) => (suporteAtivo() ? [] : c.listar(a)),
    salvar: async (a, item) => (suporteAtivo() ? undefined : c.salvar(a, item)),
    excluir: async (a, id) => (suporteAtivo() ? undefined : c.excluir(a, id)),
  };
}

export function comSuporte(r: Repositorios): Repositorios {
  const s = suporteAtivo;
  return {
    ...r,
    distribuicao: {
      ...r.distribuicao,
      obterAudioDoDia: (a, d, o) => r.distribuicao.obterAudioDoDia(a, d, s() ? { ...o, simular: true } : o),
    },
    uso: {
      ...r.uso,
      definirFavorito: (...a) => (s() ? semGravar() : r.uso.definirFavorito(...a)),
      salvarParticipacao: (...a) => (s() ? semGravar() : r.uso.salvarParticipacao(...a)),
      obterAnotacao: async (...a) => (s() ? null : r.uso.obterAnotacao(...a)),
      salvarAnotacao: (...a) => (s() ? semGravar() : r.uso.salvarAnotacao(...a)),
      salvarProgresso: (...a) => (s() ? semGravar() : r.uso.salvarProgresso(...a)),
      listarPraticas: async (...a) => (s() ? [] : r.uso.listarPraticas(...a)),
      registrarPratica: (...a) => (s() ? semGravar() : r.uso.registrarPratica(...a)),
      obterHumor: async (...a) => (s() ? null : r.uso.obterHumor(...a)),
      salvarHumor: (...a) => (s() ? semGravar() : r.uso.salvarHumor(...a)),
      listarHumores: async (...a) => (s() ? [] : r.uso.listarHumores(...a)),
    },
    downloads: {
      ...r.downloads,
      baixar: (...a) => (s() ? Promise.reject(new ErroEditorial(NADA_GRAVADO)) : r.downloads.baixar(...a)),
    },
    diario: {
      ...r.diario,
      obterPerguntaDoDia: (a, d, ctx) => r.diario.obterPerguntaDoDia(a, d, s() ? { ...ctx, simular: true } : ctx),
      registros: colecaoPrivada(r.diario.registros),
      obterRascunho: async (...a) => (s() ? null : r.diario.obterRascunho(...a)),
      salvarRascunho: (...a) => (s() ? semGravar() : r.diario.salvarRascunho(...a)),
      removerRascunho: (...a) => (s() ? semGravar() : r.diario.removerRascunho(...a)),
    },
    planner: {
      ...r.planner,
      tarefas: colecaoPrivada(r.planner.tarefas),
      metas: colecaoPrivada(r.planner.metas),
      habitos: colecaoPrivada(r.planner.habitos),
      lembretes: colecaoPrivada(r.planner.lembretes),
      observacoes: colecaoPrivada(r.planner.observacoes),
    },
  };
}
