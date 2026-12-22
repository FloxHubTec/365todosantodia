/**
 * Conta autenticada e segundo fator.
 *
 * A identidade vem sempre do token Bearer, conferido no Supabase Auth. O tipo
 * da conta e a situação vêm do banco, nunca do corpo da requisição.
 */
import { clienteServidor } from './clienteServidor';
import { ErroApi } from './erros';
import { verificarLimite } from './limitacao';
import { exigirUsuario, type UsuarioAutenticado } from './sessao';

export type TipoConta = 'assinante' | 'administrador' | 'master';

export interface ContaAutenticada {
  usuario: UsuarioAutenticado;
  tipo: TipoConta;
  nome: string;
  /** Token recebido. Usado só para conferir o nível do segundo fator. */
  token: string;
}

/** Assinante da própria conta autenticada. Nunca aceita identificador do corpo. */
export async function assinanteDaConta(conta: ContaAutenticada): Promise<{ id: string; nome: string } | null> {
  const { data, error } = await clienteServidor().from('assinantes').select('id, nome').eq('usuario_id', conta.usuario.id).maybeSingle();
  if (error) throw new ErroApi('INTERNO', 'Não foi possível confirmar seu cadastro agora.', { causa: error });
  return data ? { id: data.id as string, nome: data.nome as string } : null;
}

export function tokenDaRequisicao(requisicao: Request): string {
  const cabecalho = requisicao.headers.get('authorization') ?? '';
  return cabecalho.toLowerCase().startsWith('bearer ') ? cabecalho.slice(7).trim() : '';
}

export async function exigirConta(requisicao: Request): Promise<ContaAutenticada> {
  const usuario = await exigirUsuario(requisicao);
  // Chave opaca: o token nunca é gravado, só usado como identificador temporário.
  const bruto = tokenDaRequisicao(requisicao);
  const chave = bruto.length > 16 ? `${bruto.slice(0, 8)}...${bruto.slice(-8)}` : 'curto';
  if (!verificarLimite('conta', chave, 120, 60_000).permitido) {
    throw new ErroApi('LIMITE_EXCEDIDO', 'Muitas solicitações. Aguarde um momento e tente de novo.');
  }
  const cliente = clienteServidor();
  const { data, error } = await cliente
    .from('usuarios')
    .select('tipo, situacao, email')
    .eq('id', usuario.id)
    .maybeSingle();
  if (error) throw new ErroApi('INTERNO', 'Não foi possível confirmar sua conta agora.', { causa: error });
  if (!data) throw new ErroApi('NAO_AUTENTICADO', 'Sua conta não foi encontrada. Entre de novo.');
  if (data.situacao !== 'ativo') {
    throw new ErroApi('SEM_PERMISSAO', 'Sua conta está suspensa. Fale com a FloxHub.');
  }

  const { data: assinante } = await cliente
    .from('assinantes')
    .select('nome')
    .eq('usuario_id', usuario.id)
    .maybeSingle();

  return {
    usuario,
    tipo: data.tipo as TipoConta,
    nome: (assinante?.nome as string | undefined) ?? usuario.nome ?? usuario.email ?? 'Conta',
    token: tokenDaRequisicao(requisicao),
  };
}

/** Nível de garantia do token: aal1 sem segundo fator, aal2 com. */
export function nivelDoToken(token: string): 'aal1' | 'aal2' | null {
  const carga = token.split('.')[1];
  if (!carga) return null;
  try {
    const dados = JSON.parse(Buffer.from(carga, 'base64url').toString('utf8')) as { aal?: unknown };
    return dados.aal === 'aal2' ? 'aal2' : 'aal1';
  } catch {
    return null;
  }
}

/**
 * Com um fator verificado na conta, o token precisa ser de segundo fator.
 * Sem fator ainda inscrito, a entrada é permitida até a tela de inscrição existir.
 */
export async function exigirSegundoFatorSeAtivo(conta: ContaAutenticada): Promise<void> {
  const { data, error } = await clienteServidor().auth.admin.getUserById(conta.usuario.id);
  if (error) {
    throw new ErroApi('INTERNO', 'Não foi possível conferir a segurança da conta agora.', { causa: error });
  }
  const fatores = data.user?.factors ?? [];
  const temFatorVerificado = fatores.some((fator) => fator.status === 'verified');
  if (temFatorVerificado && nivelDoToken(conta.token) !== 'aal2') {
    throw new ErroApi('SEM_PERMISSAO', 'Confirme o segundo fator da sua conta para continuar.');
  }
}

/** Exclusivo do ADM Master, já com o segundo fator conferido. */
export async function exigirMaster(requisicao: Request): Promise<ContaAutenticada> {
  const conta = await exigirConta(requisicao);
  if (conta.tipo !== 'master') throw new ErroApi('SEM_PERMISSAO', 'Esta área é exclusiva do ADM Master.');
  await exigirSegundoFatorSeAtivo(conta);
  return conta;
}
