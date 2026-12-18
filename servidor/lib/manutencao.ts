/**
 * Manutenção da base pelo ADM Master.
 *
 * Duas operações, sempre com motivo e registradas na auditoria:
 * - bloquear contas de teste (@exemplo.test) no Auth e suspender o perfil;
 * - reiniciar a base, mantendo apenas a conta Master (função SQL reiniciar_base).
 *
 * A exclusão dessas contas não é feita: o histórico de auditoria as referencia e
 * o banco recusa apagar (gatilho de imutabilidade). Bloquear resolve o acesso.
 *
 * Nada aqui roda por engano: o reinício exige o e-mail do próprio Master digitado
 * de novo, e o servidor confere contra a conta autenticada.
 */
import { registrarEvento } from './auditoria';
import { clienteServidor } from './clienteServidor';
import { ErroApi } from './erros';

const SUFIXO_CONTA_TESTE = '@exemplo.test';
const MOTIVO_MINIMO = 10;

export interface ContaDeTeste {
  id: string;
  email: string;
  perfil: string | null;
  bloqueada: boolean;
}

export interface PreviaManutencao {
  emailMaster: string;
  usuarios: number;
  administradores: number;
  assinantes: number;
  contasTeste: number;
  contasTesteComAcesso: number;
}

export interface ResultadoContasTeste {
  bloqueadas: string[];
}

export interface ResultadoReinicio {
  mantido: string;
  usuariosRemovidos: number;
}

const banco = () => clienteServidor();

/** Conta de teste é a que termina em @exemplo.test. @exemplo.invalid fica de fora. */
export function ehContaDeTeste(email: string | null | undefined): boolean {
  return (email ?? '').trim().toLowerCase().endsWith(SUFIXO_CONTA_TESTE);
}

/** A confirmação é o e-mail do Master, sem diferenciar maiúsculas nem espaços nas pontas. */
export function confirmacaoConfere(confirmacao: string, email: string): boolean {
  return confirmacao.trim().toLowerCase() === email.trim().toLowerCase();
}

/** Conta de teste ainda com acesso: não banida no Auth e com perfil ativo. */
export function contaComAcesso(c: Pick<ContaDeTeste, 'bloqueada' | 'perfil'>): boolean {
  return !c.bloqueada && c.perfil === 'ativo';
}

function exigirMotivo(motivo: string): void {
  if (motivo.trim().length < MOTIVO_MINIMO) {
    throw new ErroApi('DADOS_INVALIDOS', `Explique o motivo em pelo menos ${MOTIVO_MINIMO} caracteres.`);
  }
}

async function emailDoMaster(masterId: string): Promise<string> {
  const { data, error } = await banco().from('usuarios').select('email, tipo').eq('id', masterId).maybeSingle();
  if (error) throw new ErroApi('INTERNO', 'Não foi possível conferir a conta Master.', { causa: error });
  if (!data || data.tipo !== 'master') throw new ErroApi('SEM_PERMISSAO', 'Esta área é exclusiva do ADM Master.');
  return String(data.email ?? '');
}

/** Lê as contas @exemplo.test direto do Auth, pela função SQL (a API de listagem falha em produção). */
async function contasDeTeste(): Promise<ContaDeTeste[]> {
  const { data, error } = await banco().rpc('contas_de_teste');
  if (error) throw new ErroApi('INTERNO', 'Não foi possível listar as contas de teste.', { causa: error });
  return ((data ?? []) as Array<{ id: string; email: string | null; perfil: string | null; bloqueada: boolean }>).map((c) => ({
    id: c.id,
    email: c.email ?? c.id,
    perfil: c.perfil,
    bloqueada: Boolean(c.bloqueada),
  }));
}

/** O que existe hoje, para a tela mostrar o tamanho da operação antes de confirmar. */
export async function previa(masterId: string): Promise<PreviaManutencao> {
  const emailMaster = await emailDoMaster(masterId);
  const [usuarios, administradores, assinantes, contas] = await Promise.all([
    banco().from('usuarios').select('id', { count: 'exact', head: true }),
    banco().from('administradores').select('id', { count: 'exact', head: true }),
    banco().from('assinantes').select('id', { count: 'exact', head: true }),
    contasDeTeste(),
  ]);
  for (const r of [usuarios, administradores, assinantes]) {
    if (r.error) throw new ErroApi('INTERNO', 'Não foi possível contar os dados da base.', { causa: r.error });
  }
  return {
    emailMaster,
    usuarios: usuarios.count ?? 0,
    administradores: administradores.count ?? 0,
    assinantes: assinantes.count ?? 0,
    contasTeste: contas.length,
    contasTesteComAcesso: contas.filter(contaComAcesso).length,
  };
}

/** Bane as contas @exemplo.test no Auth e suspende o perfil. O Master nunca entra na lista. */
export async function bloquearContasDeTeste(masterId: string, motivo: string): Promise<ResultadoContasTeste> {
  exigirMotivo(motivo);
  const { data, error } = await banco().rpc('bloquear_contas_de_teste');
  if (error) throw new ErroApi('INTERNO', 'Não foi possível bloquear as contas de teste.', { causa: error });
  const bloqueadas = ((data ?? []) as Array<{ email: string | null }>).map((c) => c.email ?? 'sem e-mail');
  await registrarEvento({
    categoria: 'governanca',
    acao: 'contas_teste_bloqueadas',
    ator: { id: masterId, nome: 'ADM Master', perfil: 'master' },
    detalhe: motivo.trim(),
    dados: { bloqueadas: bloqueadas.length },
  });
  return { bloqueadas };
}

/** Reinicia a base mantendo só a conta Master. Irreversível, por isso a confirmação dupla. */
export async function reiniciarBase(masterId: string, confirmacao: string, motivo: string): Promise<ResultadoReinicio> {
  exigirMotivo(motivo);
  const emailMaster = await emailDoMaster(masterId);
  if (!confirmacaoConfere(confirmacao, emailMaster)) {
    throw new ErroApi('DADOS_INVALIDOS', 'Digite o seu e-mail exatamente como aparece na conta Master para confirmar.');
  }
  const { data, error } = await banco().rpc('reiniciar_base', { p_master: masterId });
  if (error) throw new ErroApi('INTERNO', 'Não foi possível reiniciar a base. Nada foi apagado.', { causa: error });
  const resultado = (data ?? {}) as { mantido?: string; usuarios_removidos?: number };
  const mantido = resultado.mantido ?? emailMaster;
  const usuariosRemovidos = resultado.usuarios_removidos ?? 0;
  // A auditoria foi limpa junto; este é o primeiro registro da base nova.
  await registrarEvento({
    categoria: 'governanca',
    acao: 'base_reiniciada',
    ator: { id: masterId, nome: 'ADM Master', perfil: 'master' },
    detalhe: motivo.trim(),
    dados: { mantido, usuarios_removidos: usuariosRemovidos },
  });
  return { mantido, usuariosRemovidos };
}
