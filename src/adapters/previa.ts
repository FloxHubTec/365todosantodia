/**
 * Pré-visualização administrativa (PROMPT 10, seção 21). A administração abre as
 * telas reais do aplicativo num quadro com `?previa=1`. A prévia só vale dentro do
 * quadro e depois que a sessão confirma um perfil da equipe. Enquanto ativa:
 * itens ainda não publicados aparecem, nada de uso é gravado e o plano escolhido
 * na página de prévia vale para a elegibilidade.
 */
import { ErroEditorial } from '@/types/erros';
import type { ColecaoPessoal, Repositorios } from './contratos';
import { sobrescrever } from './envoltorio';

export interface PedidoPrevia {
  planoId: string | null;
  textoAmpliado: boolean;
}

function emQuadro(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function pedidoNaUrl(): PedidoPrevia | null {
  if (typeof window === 'undefined' || !emQuadro()) return null;
  const p = new URLSearchParams(window.location.search);
  if (p.get('previa') !== '1') return null;
  return { planoId: p.get('plano') || null, textoAmpliado: p.get('texto') === 'ampliado' };
}

let pedido: PedidoPrevia | null = pedidoNaUrl();
let confirmada = false;

export function confirmarPrevia(perfil: string | null | undefined): PedidoPrevia | null {
  confirmada = pedido !== null && (perfil === 'administrador' || perfil === 'master');
  return confirmada ? pedido : null;
}
export const previaAtiva = () => confirmada;
export const pedidoDePrevia = () => (confirmada ? pedido : null);

export function simularPedidoDePrevia(p: PedidoPrevia | null) {
  pedido = p;
  confirmada = false;
}

const NADA_GRAVADO = 'Na pré-visualização nada é baixado nem registrado.';
const semGravar = async () => undefined;
function colecaoSemGravar<T extends { id: string }>(c: ColecaoPessoal<T>): ColecaoPessoal<T> {
  return {
    listar: c.listar,
    salvar: async (a, item) => (previaAtiva() ? undefined : c.salvar(a, item)),
    excluir: async (a, id) => (previaAtiva() ? undefined : c.excluir(a, id)),
  };
}

export function comPrevia(r: Repositorios): Repositorios {
  const ver = <T extends object>(o?: T) => (previaAtiva() ? { incluirNaoPublicados: true, ...o } : o);
  return {
    ...r,
    conteudos: sobrescrever(r.conteudos, {
      listar: (f) => r.conteudos.listar(ver(f) ?? f),
      obter: (id, o) => r.conteudos.obter(id, ver(o)),
      listarJornadas: (f) => r.conteudos.listarJornadas(ver(f)),
      obterJornada: (slug, o) => r.conteudos.obterJornada(slug, ver(o)),
      obterEtapa: (id, o) => r.conteudos.obterEtapa(id, ver(o)),
    }),
    distribuicao: sobrescrever(r.distribuicao, {
      obterAudioDoDia: (a, d, o) => r.distribuicao.obterAudioDoDia(a, d, previaAtiva() ? { simular: true, planoId: pedido?.planoId ?? null, ...o } : o),
      listarHistorico: (a) => r.distribuicao.listarHistorico(a),
    }),
    uso: sobrescrever(r.uso, {
      definirFavorito: (...a) => (previaAtiva() ? semGravar() : r.uso.definirFavorito(...a)),
      salvarParticipacao: (...a) => (previaAtiva() ? semGravar() : r.uso.salvarParticipacao(...a)),
      salvarAnotacao: (...a) => (previaAtiva() ? semGravar() : r.uso.salvarAnotacao(...a)),
      salvarProgresso: (...a) => (previaAtiva() ? semGravar() : r.uso.salvarProgresso(...a)),
      registrarPratica: (...a) => (previaAtiva() ? semGravar() : r.uso.registrarPratica(...a)),
      salvarHumor: (...a) => (previaAtiva() ? semGravar() : r.uso.salvarHumor(...a)),
    }),
    downloads: sobrescrever(r.downloads, {
      baixar: (...a) => (previaAtiva() ? Promise.reject(new ErroEditorial(NADA_GRAVADO)) : r.downloads.baixar(...a)),
    }),
    diario: sobrescrever(r.diario, {
      obterPerguntaDoDia: (a, d, ctx) => r.diario.obterPerguntaDoDia(a, d, previaAtiva() ? { ...ctx, simular: true, planoId: pedido?.planoId ?? null } : ctx),
      registros: colecaoSemGravar(r.diario.registros),
      salvarRascunho: (...a) => (previaAtiva() ? semGravar() : r.diario.salvarRascunho(...a)),
      removerRascunho: (...a) => (previaAtiva() ? semGravar() : r.diario.removerRascunho(...a)),
    }),
    planner: sobrescrever(r.planner, {
      tarefas: colecaoSemGravar(r.planner.tarefas),
      metas: colecaoSemGravar(r.planner.metas),
      habitos: colecaoSemGravar(r.planner.habitos),
      lembretes: colecaoSemGravar(r.planner.lembretes),
      observacoes: colecaoSemGravar(r.planner.observacoes),
    }),
  };
}
