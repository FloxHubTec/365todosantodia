/**
 * Autorização administrativa no servidor.
 *
 * Repete a mesma regra de src/utils/permissoes.ts: ADM Master pode tudo;
 * administrador só o que a função concede, com negação individual vencendo;
 * módulos exclusivos do Master nunca são delegados. A identidade vem do token.
 */
import { clienteServidor } from './clienteServidor';
import type { ContaAutenticada } from './conta';
import { ErroApi } from './erros';

/** Módulos não delegáveis (src/config/modulos.ts, delegavel: false). */
export const MODULOS_EXCLUSIVOS_DO_MASTER = new Set([
  'ajustes_financeiros',
  'governanca',
  'integracoes',
  'split',
  'config_distribuicao',
  'auditoria',
  'infraestrutura',
]);

/** Nunca desligados pelo interruptor de módulos: porta de entrada e atendimento (PD-168). */
export const MODULOS_SEMPRE_ATIVOS = new Set(['dashboard', 'suporte']);

/** Módulos inteiros desligados pelo ADM Master. Lista vazia quando nada foi desligado. */
export async function modulosDesativadosNoServidor(): Promise<string[]> {
  const { data, error } = await clienteServidor()
    .from('dados_administrativos')
    .select('dados')
    .eq('modulo', 'governanca')
    .eq('colecao', 'modulos_desativados')
    .eq('registro_id', 'principal')
    .maybeSingle();
  if (error) throw new ErroApi('INTERNO', 'Não foi possível conferir os módulos agora.', { causa: error });
  const dados = (data?.dados ?? {}) as { desativados?: unknown };
  return Array.isArray(dados.desativados) ? dados.desativados.filter((m): m is string => typeof m === 'string') : [];
}

interface PermissaoBanco {
  id: string;
  modulo: string;
  acao: string;
}

/** Mesma decisão do menu e das guardas, agora sem confiar no navegador. */
export async function podeNoServidor(conta: ContaAutenticada, modulo: string, acao: string): Promise<boolean> {
  if (conta.tipo === 'master') return true;
  if (conta.tipo !== 'administrador' || MODULOS_EXCLUSIVOS_DO_MASTER.has(modulo)) return false;

  const cliente = clienteServidor();
  const { data: administrador, error } = await cliente
    .from('administradores')
    .select('id, situacao')
    .eq('usuario_id', conta.usuario.id)
    .maybeSingle();
  if (error) throw new ErroApi('INTERNO', 'Não foi possível conferir sua permissão agora.', { causa: error });
  if (!administrador || administrador.situacao !== 'ativo') return false;
  // Interruptor do módulo: vence funções e concessões, mas não o ADM Master (PD-168).
  if ((await modulosDesativadosNoServidor()).includes(modulo)) return false;

  const [{ data: individuais }, { data: funcoes }, { data: permissoes }] = await Promise.all([
    cliente.from('administrador_permissoes').select('permissao_id, tipo').eq('administrador_id', administrador.id),
    cliente.from('administrador_funcoes').select('funcao_id').eq('administrador_id', administrador.id),
    cliente.from('permissoes').select('id, modulo, acao'),
  ]);

  const porId = new Map(((permissoes ?? []) as PermissaoBanco[]).map((p) => [p.id, p]));
  const proprias = (individuais ?? []).flatMap((i) => {
    const permissao = porId.get(i.permissao_id as string);
    return permissao ? [{ ...permissao, tipo: i.tipo as 'concessao' | 'negacao' }] : [];
  });
  if (proprias.some((p) => p.tipo === 'negacao' && p.modulo === modulo && p.acao === acao)) return false;
  if (proprias.some((p) => p.tipo === 'concessao' && p.modulo === modulo && p.acao === acao)) return true;

  const funcaoIds = (funcoes ?? []).map((f) => f.funcao_id as string);
  if (!funcaoIds.length) return false;
  const { data: vinculos, error: erroVinculos } = await cliente.from('funcao_permissoes').select('permissao_id').in('funcao_id', funcaoIds);
  if (erroVinculos) throw new ErroApi('INTERNO', 'Não foi possível conferir sua permissão agora.', { causa: erroVinculos });
  return (vinculos ?? []).some((v) => {
    const permissao = porId.get(v.permissao_id as string);
    return permissao?.modulo === modulo && permissao?.acao === acao;
  });
}

export async function exigirPermissaoNoServidor(conta: ContaAutenticada, modulo: string, acoes: string | string[]): Promise<void> {
  const lista = Array.isArray(acoes) ? acoes : [acoes];
  for (const acao of lista) {
    if (await podeNoServidor(conta, modulo, acao)) return;
  }
  throw new ErroApi('SEM_PERMISSAO', 'Sua conta não tem permissão para esta ação.');
}
