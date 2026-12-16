/**
 * Sessão de suporte do ADM Master (PROMPT 14, seções 10 a 14; PERMISSOES seção 6). O ADM Master
 * abre as telas reais do aplicativo ou da Administração 365 como outra conta vê, num quadro,
 * somente para leitura. Não pede senha, não autentica em nome de ninguém, não grava nada em nome
 * da pessoa e não mostra diário, registros emocionais, gratidão, metas, tarefas, senhas ou cartão.
 * Início, encerramento e tentativas bloqueadas vão para a Central de Logs e Auditoria.
 */
import { repositorios } from '@/adapters';
import type { Id, Sessao, SessaoSuporte } from '@/types';
import { ErroAcesso, ErroEditorial } from '@/types/erros';
import { registrarEvento } from './registroAuditoria';
import type { Operador } from './gestao';

/** Depois disso a sessão vale como encerrada, mesmo sem clicar em Encerrar. */
export const DURACAO_MAXIMA_HORAS = 4;

function exigirMaster(op: Operador | null): asserts op is Operador {
  if (!op || op.perfil !== 'master') throw new ErroAcesso('sem_permissao');
}

export const sessaoVigente = (s: SessaoSuporte, agora: Date = new Date()) => s.encerradaEm === null && agora.getTime() - new Date(s.iniciadaEm).getTime() < DURACAO_MAXIMA_HORAS * 3_600_000;

/** Suporte apoiado no servidor real, quando o adaptador oferece. */
const suporteNoServidor = () => repositorios.autenticacao.suporteServidor;

export interface PedidoSessaoSuporte {
  tipo: 'assinante' | 'administrador';
  /** Assinante: id do assinante. Administrador: id da ficha administrativa. */
  alvoId: Id;
  motivo: string;
  chamadoId: Id | null;
}

/** Candidatos: assinantes da base e administradores 365 ativos ou suspensos (nunca o ADM Master). */
export async function listarAlvos(op: Operador | null) {
  const servidor = suporteNoServidor();
  if (servidor) return servidor.listarAlvos();
  exigirMaster(op);
  const [base, fichas, usuarios] = await Promise.all([repositorios.administracao.carregarBase(), repositorios.governanca.listarFichas(), repositorios.administracao.listarAdministradores()]);
  const masters = new Set(usuarios.filter((u) => u.usuario.tipo === 'master').map((u) => u.usuario.id));
  return {
    assinantes: base.registros.map((r) => ({ id: r.assinante.id, nome: r.assinante.nome, numero: r.assinante.numeroPublico, email: r.email })),
    administradores: fichas.filter((f) => !f.arquivado && !masters.has(f.administrador.usuarioId)).map((f) => ({ id: f.administrador.id, nome: f.nome, email: f.email, departamento: f.departamento })),
  };
}

export async function iniciarSessaoSuporte(op: Operador | null, p: PedidoSessaoSuporte, agora: Date = new Date()): Promise<SessaoSuporte> {
  const servidor = suporteNoServidor();
  if (servidor) return servidor.iniciar(p);
  exigirMaster(op);
  const faltas: Array<{ campo: string; texto: string }> = [];
  if (p.motivo.trim().length < 10) faltas.push({ campo: 'motivo', texto: 'Explique o motivo da sessão em pelo menos 10 caracteres.' });
  const alvos = await listarAlvos(op);
  const assinante = p.tipo === 'assinante' ? alvos.assinantes.find((a) => a.id === p.alvoId) : undefined;
  const admin = p.tipo === 'administrador' ? alvos.administradores.find((a) => a.id === p.alvoId) : undefined;
  if (!assinante && !admin) faltas.push({ campo: 'alvo', texto: 'Escolha uma conta da lista.' });
  if (faltas.length) throw new ErroEditorial('Revise os campos indicados.', faltas);
  let usuarioId: Id;
  if (assinante) {
    const registro = (await repositorios.administracao.carregarBase()).registros.find((r) => r.assinante.id === assinante.id);
    usuarioId = registro?.assinante.usuarioId ?? '';
  } else {
    usuarioId = (await repositorios.governanca.listarFichas()).find((f) => f.administrador.id === admin?.id)?.administrador.usuarioId ?? '';
  }
  const sessao: SessaoSuporte = {
    id: `sup-${crypto.randomUUID()}`,
    responsavel: { id: op.autor.id, nome: op.autor.nome },
    alvo: { tipo: p.tipo, usuarioId, rotulo: assinante ? assinante.numero : (admin?.nome ?? ''), numero: assinante?.numero ?? null },
    motivo: p.motivo.trim(),
    chamadoId: p.chamadoId,
    iniciadaEm: agora.toISOString(),
    encerradaEm: null,
  };
  await repositorios.governanca.salvarSessaoSuporte(sessao);
  await registrarEvento({
    categoria: 'suporte',
    acao: 'sessao_suporte_iniciada',
    responsavel: { id: op.autor.id, nome: op.autor.nome, perfil: 'master' },
    modulo: 'suporte',
    recurso: { tipo: p.tipo, id: p.alvoId, rotulo: sessao.alvo.rotulo },
    resultado: 'sucesso',
    origem: 'adm_master',
    correlacao: sessao.id,
    assinanteNumero: sessao.alvo.numero,
    chamadoId: p.chamadoId,
    detalhe: `Sessão de suporte somente leitura como ${p.tipo === 'assinante' ? 'assinante' : 'administrador 365'}. Motivo: ${sessao.motivo}`,
  });
  return sessao;
}

export async function obterSessaoSuporte(op: Operador | null, id: Id, agora: Date = new Date()): Promise<(SessaoSuporte & { vigente: boolean }) | null> {
  const servidor = suporteNoServidor();
  if (servidor) {
    const s = (await servidor.listarSessoes()).find((x) => x.id === id);
    return s ? { ...s, vigente: sessaoVigente(s, agora) } : null;
  }
  exigirMaster(op);
  const s = (await repositorios.governanca.listarSessoesSuporte()).find((x) => x.id === id);
  return s ? { ...s, vigente: sessaoVigente(s, agora) } : null;
}

export async function listarSessoesSuporte(op: Operador | null, agora: Date = new Date()) {
  const servidor = suporteNoServidor();
  if (servidor) return (await servidor.listarSessoes()).map((s) => ({ ...s, vigente: sessaoVigente(s, agora) }));
  exigirMaster(op);
  return (await repositorios.governanca.listarSessoesSuporte()).map((s) => ({ ...s, vigente: sessaoVigente(s, agora) }));
}

export async function encerrarSessaoSuporte(op: Operador | null, id: Id, agora: Date = new Date()): Promise<SessaoSuporte | null> {
  const servidor = suporteNoServidor();
  if (servidor) return servidor.encerrar(id);
  exigirMaster(op);
  const s = (await repositorios.governanca.listarSessoesSuporte()).find((x) => x.id === id);
  if (!s || s.encerradaEm) return s ?? null;
  const encerrada = { ...s, encerradaEm: agora.toISOString() };
  await repositorios.governanca.salvarSessaoSuporte(encerrada);
  await registrarEvento({
    categoria: 'suporte',
    acao: 'sessao_suporte_encerrada',
    responsavel: { id: op.autor.id, nome: op.autor.nome, perfil: 'master' },
    modulo: 'suporte',
    recurso: { tipo: s.alvo.tipo, id: null, rotulo: s.alvo.rotulo },
    resultado: 'sucesso',
    origem: 'adm_master',
    correlacao: s.id,
    assinanteNumero: s.alvo.numero,
    chamadoId: s.chamadoId,
    detalhe: 'Sessão de suporte encerrada.',
  });
  return encerrada;
}

/** Telas que podem abrir no quadro: aplicativo para assinante, Administração 365 para administrador. */
export function caminhoDaSessaoValido(tipo: SessaoSuporte['alvo']['tipo'], caminho: string): boolean {
  if (caminho.includes('..') || !/^\/[\w\-./%]*$/.test(caminho)) return false;
  return tipo === 'assinante' ? /^\/app(\/|$)/.test(caminho) : /^\/admin(\/|$)/.test(caminho);
}

export function enderecoDaSessao(s: Pick<SessaoSuporte, 'id' | 'alvo'>, caminho: string): string {
  const destino = caminhoDaSessaoValido(s.alvo.tipo, caminho) ? caminho : s.alvo.tipo === 'assinante' ? '/app/hoje' : '/admin';
  return `${destino}?suporte=${encodeURIComponent(s.id)}`;
}

export { confirmarSuporte, pedidoDeSuporte, sessaoDeSuporteAtiva, suporteAtivo } from '@/adapters/suporte';

/**
 * Dentro do quadro: só vale para a conta ADM Master que abriu a sessão, enquanto ela estiver
 * vigente. Devolve a identidade de leitura da conta atendida, sem senha e sem guardar nada.
 */
export async function prepararSessaoDoQuadro(id: Id, real: Sessao | null, agora: Date = new Date()): Promise<{ registro: SessaoSuporte; identidade: Sessao } | null> {
  const servidor = suporteNoServidor();
  if (servidor) return servidor.prepararQuadro(id);
  if (!real || real.perfil !== 'master') return null;
  const registro = (await repositorios.governanca.listarSessoesSuporte()).find((x) => x.id === id);
  if (!registro || !sessaoVigente(registro, agora) || registro.responsavel.id !== real.usuario.id) return null;
  const identidade = await repositorios.autenticacao.identidadeParaSuporte(registro.alvo.usuarioId);
  if (!identidade || identidade.perfil === 'master') return null;
  return { registro, identidade };
}
