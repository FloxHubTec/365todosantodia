/**
 * Gestão de contas pelo ADM Master: suspender, liberar e excluir qualquer pessoa.
 *
 * Suspender bloqueia a entrada no Auth e nas regras do banco, sem apagar nada.
 * Excluir apaga o login e todos os dados da pessoa no banco, numa única transação
 * (função `excluir_conta`). Ficam só os pagamentos confirmados, sem ligação com a pessoa,
 * e a auditoria. O e-mail fica livre: uma compra futura cria outra conta.
 */
import { registrarEvento } from './auditoria';
import { clienteServidor } from './clienteServidor';
import type { ContaAutenticada } from './conta';
import { ErroApi } from './erros';
import { cancelarRecorrencias } from './recorrencia';

export const ACOES_CONTA = ['suspender', 'liberar', 'excluir'] as const;
export type AcaoConta = (typeof ACOES_CONTA)[number];

const BLOQUEIO = '876000h';

interface LinhaConta {
  id: string;
  email: string;
  tipo: string;
  situacao: string;
}

/** Motivo da recusa, em português, ou null quando a ação pode seguir. */
export function recusaDaAcao(alvo: LinhaConta | null, operadorId: string, acao: AcaoConta, confirmacao: string): string | null {
  if (!alvo) return 'Esta conta não existe mais.';
  if (alvo.id === operadorId) return 'Ninguém suspende ou exclui a própria conta.';
  if (alvo.tipo === 'master') return 'A conta ADM Master não é alterada por aqui.';
  if (acao === 'excluir' && confirmacao.trim().toLowerCase() !== alvo.email.trim().toLowerCase()) return 'Para excluir, digite o e-mail da conta exatamente como aparece na tela.';
  return null;
}

const conferir = (error: unknown): void => {
  if (error) throw new ErroApi('INTERNO', 'Não foi possível concluir agora. Tente de novo.', { causa: error });
};

/** Bloqueia ou libera a entrada da conta. Usado também pela ficha do administrador. */
export async function definirBloqueio(usuarioId: string, bloquear: boolean): Promise<void> {
  const cliente = clienteServidor();
  const situacao = bloquear ? 'suspenso' : 'ativo';
  conferir((await cliente.from('usuarios').update({ situacao }).eq('id', usuarioId)).error);
  conferir((await cliente.auth.admin.updateUserById(usuarioId, { ban_duration: bloquear ? BLOQUEIO : 'none' })).error);
}

export async function mudarConta(operador: ContaAutenticada, usuarioId: string, acao: AcaoConta, motivo: string, confirmacao: string): Promise<void> {
  const cliente = clienteServidor();
  const { data, error } = await cliente.from('usuarios').select('id, email, tipo, situacao').eq('id', usuarioId).maybeSingle();
  conferir(error);
  const alvo = data as LinhaConta | null;
  const recusa = recusaDaAcao(alvo, operador.usuario.id, acao, confirmacao);
  if (recusa || !alvo) throw new ErroApi('DADOS_INVALIDOS', recusa ?? 'Esta conta não existe mais.');

  if (acao === 'excluir') {
    // Conta excluída não pode continuar sendo cobrada: sem o cancelamento, a exclusão não segue.
    const { data: assinante, error: erroAssinante } = await cliente.from('assinantes').select('id').eq('usuario_id', alvo.id).maybeSingle();
    conferir(erroAssinante);
    if (assinante) await cancelarRecorrencias(assinante.id as string);
    conferir((await cliente.rpc('excluir_conta', { p_usuario: alvo.id })).error);
  } else {
    await definirBloqueio(alvo.id, acao === 'suspender');
    conferir((await cliente.from('administradores').update({ situacao: acao === 'liberar' ? 'ativo' : 'suspenso' }).eq('usuario_id', alvo.id)).error);
  }

  const passado: Record<AcaoConta, string> = { suspender: 'suspensa', liberar: 'liberada', excluir: 'excluída' };
  await registrarEvento({
    categoria: 'governanca',
    acao: `conta_${acao}`,
    ator: { id: operador.usuario.id, nome: operador.nome, perfil: operador.tipo },
    // Conta excluída não existe mais para ser referenciada: o identificador vai nos dados.
    alvoUsuarioId: acao === 'excluir' ? null : alvo.id,
    detalhe: `Conta ${passado[acao]} pelo ADM Master.`,
    dados: { tipo: alvo.tipo, motivo, conta_id: alvo.id },
  });
}
