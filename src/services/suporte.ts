/**
 * Pedidos de ajuda técnica (PROMPT 09, seções 27 a 32). O assinante abre e acompanha no
 * aplicativo; a equipe 365 atende; a FloxHub investiga o que for técnico. Nada é enviado por
 * e-mail ou WhatsApp. "Preciso de uma Pausa" é outra coisa e nunca vira chamado.
 */
import { repositorios } from '@/adapters';
import type { MudancaChamado, NovoChamado } from '@/adapters/contratos';
import type { CategoriaChamado, Chamado, ContextoTecnico, CriteriosCRM, Id, Sessao } from '@/types';
import { ErroAcesso } from '@/types/erros';
import { filtrarRegistros } from '@/utils/crm';
import { filtrarChamados, STATUS_CHAMADO, type FiltroChamados } from '@/utils/suporte';
import { estadoAplicacaoInstalavel } from '@/pwa/registrar';
import { contarPendentes } from '@/storage/filaSincronizacao';
import { exigir, registrarOperacao, type Operador } from './gestao';

/** Só o que o aparelho informa agora; sem identificar o aparelho nem acessar nada remotamente. */
export async function coletarContextoTecnico(assinanteId: Id | null = null): Promise<ContextoTecnico> {
  const ua = navigator.userAgent;
  const navegador = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Outro navegador';
  const dispositivo = /iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'celular' : 'computador';
  let armazenamento: ContextoTecnico['armazenamento'] = 'desconhecido';
  try {
    armazenamento = typeof indexedDB === 'undefined' ? 'indisponivel' : 'disponivel';
  } catch {
    armazenamento = 'indisponivel';
  }
  return { versaoAplicativo: __VERSAO_APLICACAO__, navegador, dispositivo, online: navigator.onLine, armazenamento, reportadoEm: new Date().toISOString(), aplicativo: await estadoDoAplicativo(assinanteId) };
}

/**
 * Instalação, service worker, cache, downloads, espaço e sincronização deste aparelho (PROMPT 15,
 * seção 25). Só números e situações; nunca nomes de arquivos pessoais ou conteúdo íntimo.
 */
async function estadoDoAplicativo(assinanteId: string | null): Promise<NonNullable<ContextoTecnico['aplicativo']>> {
  const [pwa, downloads, espaco, pendentes] = await Promise.all([
    estadoAplicacaoInstalavel().catch(() => null),
    assinanteId ? repositorios.downloads.listar(assinanteId).catch(() => []) : Promise.resolve([]),
    navigator.storage?.estimate?.().catch(() => null) ?? Promise.resolve(null),
    contarPendentes().catch(() => 0),
  ]);
  const concluidos = downloads.filter((d) => d.situacao === 'concluido');
  return {
    instalado: pwa?.instalado ?? false,
    serviceWorker: !pwa?.suportado ? 'indisponivel' : pwa.ativo ? 'ativo' : 'inativo',
    versaoCache: pwa?.versao ?? null,
    downloads: concluidos.length,
    bytesDownloads: concluidos.reduce((t, d) => t + d.bytes, 0),
    espacoUsadoBytes: espaco && typeof espaco.usage === 'number' ? espaco.usage : null,
    pendentesSincronizacao: pendentes,
  };
}

/* Aplicativo do assinante (seção 31) */

export interface PedidoAjuda {
  assunto: string;
  descricao: string;
  categoria: CategoriaChamado;
  enviarContexto: boolean;
}

export async function abrirPedidoDeAjuda(sessao: Sessao | null, assinanteId: Id | null, p: PedidoAjuda): Promise<Chamado> {
  if (!sessao || !assinanteId) throw new ErroAcesso('sem_permissao');
  return repositorios.suporte.abrir({
    assinanteId,
    assunto: p.assunto,
    descricao: p.descricao,
    categoria: p.categoria,
    canal: 'aplicativo',
    prioridade: 'normal',
    contextoTecnico: p.enviarContexto ? await coletarContextoTecnico(assinanteId) : null,
    autor: { papel: 'assinante', id: assinanteId, nome: sessao.usuario.nome },
  });
}

/** Pedidos da própria pessoa, com o histórico visível a ela (sem notas internas). */
export async function listarMeusPedidos(assinanteId: Id): Promise<Chamado[]> {
  return (await repositorios.suporte.listar()).filter((c) => c.assinanteId === assinanteId).map(visaoDoAssinante);
}

export async function obterMeuPedido(assinanteId: Id, id: Id): Promise<Chamado | null> {
  const c = await repositorios.suporte.obter(id);
  return c && c.assinanteId === assinanteId ? visaoDoAssinante(c) : null;
}

function visaoDoAssinante(c: Chamado): Chamado {
  return { ...c, responsavel: null, contextoTecnico: null, historico: c.historico.filter((i) => i.publica) };
}

export async function responderPedido(sessao: Sessao | null, assinanteId: Id | null, id: Id, mudanca: { tipo: 'mensagem'; texto: string } | { tipo: 'reabrir'; texto: string }): Promise<Chamado> {
  if (!sessao || !assinanteId) throw new ErroAcesso('sem_permissao');
  const c = await repositorios.suporte.obter(id);
  if (!c || c.assinanteId !== assinanteId) throw new ErroAcesso('sem_permissao');
  const autor = { papel: 'assinante' as const, id: assinanteId, nome: sessao.usuario.nome };
  const atualizado =
    mudanca.tipo === 'mensagem'
      ? await repositorios.suporte.atualizar(id, { autor, tipo: 'mensagem', texto: mudanca.texto })
      : await repositorios.suporte.atualizar(id, { autor, tipo: 'status', para: 'reaberto', texto: mudanca.texto });
  return visaoDoAssinante(atualizado);
}

/* Administração (seções 27 a 30) */

export interface LinhaChamado {
  chamado: Chamado;
  nome: string;
  numeroAssinante: string;
}

/**
 * Pedidos filtrados. `pessoas` recebe os mesmos critérios do painel (plano, situação, segmento)
 * para que a lista tenha exatamente os pedidos contados no indicador.
 */
export async function listarChamadosAdmin(op: Operador | null, filtro: FiltroChamados, pessoas: CriteriosCRM = {}): Promise<{ linhas: LinhaChamado[]; todos: Chamado[]; responsaveis: Array<{ id: Id; nome: string }> }> {
  exigir(op, 'suporte', 'visualizar');
  const base = await repositorios.administracao.carregarBase();
  const porId = new Map(base.registros.map((r) => [r.assinante.id, r]));
  const grupo = Object.keys(pessoas).length ? new Set(filtrarRegistros(base, pessoas).map((r) => r.assinante.id)) : null;
  const linhas = filtrarChamados(grupo ? base.chamados.filter((c) => grupo.has(c.assinanteId)) : base.chamados, filtro).map((chamado) => ({ chamado, nome: porId.get(chamado.assinanteId)?.assinante.nome ?? 'Conta removida', numeroAssinante: porId.get(chamado.assinanteId)?.assinante.numeroPublico ?? '' }));
  const responsaveis = [...new Map(base.chamados.flatMap((c) => (c.responsavel ? [[c.responsavel.id, c.responsavel] as const] : []))).values()];
  return { linhas, todos: base.chamados, responsaveis };
}

export async function obterChamadoAdmin(op: Operador | null, id: Id) {
  exigir(op, 'suporte', 'visualizar');
  const base = await repositorios.administracao.carregarBase();
  const chamado = base.chamados.find((c) => c.id === id);
  if (!chamado) return null;
  const registro = base.registros.find((r) => r.assinante.id === chamado.assinanteId) ?? null;
  // Diagnóstico técnico detalhado é da FloxHub (seção 32); a equipe vê só a contagem.
  const ocorrencias = await repositorios.diagnostico.listar(chamado.assinanteId).catch(() => []);
  return {
    chamado,
    registro,
    ocorrencias: op.perfil === 'master' ? ocorrencias : [],
    totalOcorrencias: ocorrencias.length,
  };
}

export async function abrirChamadoPelaEquipe(op: Operador | null, d: Omit<NovoChamado, 'autor' | 'canal' | 'contextoTecnico'>): Promise<Chamado> {
  exigir(op, 'suporte', 'criar');
  const papel = op.perfil === 'master' ? 'floxhub' : 'equipe_365';
  const c = await repositorios.suporte.abrir({ ...d, canal: 'equipe', contextoTecnico: null, autor: { papel, ...op.autor } });
  await registrarOperacao(op, 'suporte', 'abrir', { tipo: 'chamado', id: c.id, rotulo: c.numero }, `Categoria ${d.categoria}`);
  return c;
}

type DistributiveOmit<T, K extends keyof T> = T extends unknown ? Omit<T, K> : never;
export type AcaoChamado = DistributiveOmit<MudancaChamado, 'autor'>;

/** Atender: editar; encaminhar à FloxHub: encaminhar; análise técnica: só o ADM Master. */
export async function atualizarChamado(op: Operador | null, id: Id, acao: AcaoChamado): Promise<Chamado> {
  exigir(op, 'suporte', acao.tipo === 'encaminhamento' ? 'encaminhar' : 'editar');
  if (acao.tipo === 'registro_tecnico' && op.perfil !== 'master') throw new ErroAcesso('sem_permissao');
  const papel = op.perfil === 'master' ? 'floxhub' : 'equipe_365';
  const c = await repositorios.suporte.atualizar(id, { ...acao, autor: { papel, ...op.autor } } as MudancaChamado);
  const detalhe = acao.tipo === 'status' ? `Situação: ${STATUS_CHAMADO[acao.para].texto}` : acao.tipo === 'atribuicao' ? `Responsável: ${acao.responsavel?.nome ?? 'ninguém'}` : acao.tipo === 'registro_tecnico' ? `Registro técnico: ${acao.categoria}` : acao.tipo;
  // O texto das mensagens não vai para o registro de operações.
  await registrarOperacao(op, 'suporte', acao.tipo, { tipo: 'chamado', id, rotulo: c.numero }, detalhe);
  return c;
}
