/**
 * Gestão de contas pelo ADM Master: suspender, liberar e excluir qualquer pessoa.
 *
 * Suspender bloqueia a entrada no Auth e nas regras do banco, sem apagar nada.
 * Excluir apaga os dados pessoais e troca a identificação da conta. A linha da conta
 * continua existindo porque pagamentos e auditoria (imutável) apontam para ela.
 * O e-mail fica livre: uma compra futura cria outra conta.
 */
import { registrarEvento } from './auditoria';
import { clienteServidor } from './clienteServidor';
import type { ContaAutenticada } from './conta';
import { ErroApi } from './erros';

export const ACOES_CONTA = ['suspender', 'liberar', 'excluir'] as const;
export type AcaoConta = (typeof ACOES_CONTA)[number];
export const NOME_CONTA_EXCLUIDA = 'Conta excluída';

const BLOQUEIO = '876000h';
const DOMINIO_EXCLUIDO = 'conta-excluida.invalid';
export const emailExcluido = (id: string): string => `excluida-${id}@${DOMINIO_EXCLUIDO}`;

interface LinhaConta {
  id: string;
  email: string;
  tipo: string;
  situacao: string;
}

/** Motivo da recusa, em português, ou null quando a ação pode seguir. */
export function recusaDaAcao(alvo: LinhaConta | null, operadorId: string, acao: AcaoConta, confirmacao: string): string | null {
  if (!alvo || alvo.situacao === 'arquivado') return 'Esta conta não existe mais.';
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

async function excluir(alvo: LinhaConta): Promise<void> {
  const cliente = clienteServidor();
  const { data: administrador, error } = await cliente.from('administradores').select('id').eq('usuario_id', alvo.id).maybeSingle();
  conferir(error);
  const { data: assinante, error: erroAssinante } = await cliente.from('assinantes').select('id').eq('usuario_id', alvo.id).maybeSingle();
  conferir(erroAssinante);

  const apagar: Array<[tabela: string, coluna: string, valor: string]> = [
    ['dados_pessoais', 'titular_id', alvo.id],
    ['sincronizacao_operacoes', 'usuario_id', alvo.id],
    ['notificacoes', 'usuario_id', alvo.id],
    ['execucoes_automacao', 'destinatario_id', alvo.id],
    ['dispositivos', 'usuario_id', alvo.id],
    ['perfis_preferencias', 'usuario_id', alvo.id],
    ['solicitacoes_exclusao', 'usuario_id', alvo.id],
  ];
  if (administrador) {
    apagar.push(['administrador_funcoes', 'administrador_id', administrador.id as string], ['administrador_permissoes', 'administrador_id', administrador.id as string]);
  }
  for (const [tabela, coluna, valor] of apagar) conferir((await cliente.from(tabela).delete().eq(coluna, valor)).error);

  if (administrador) conferir((await cliente.from('administradores').update({ situacao: 'arquivado' }).eq('id', administrador.id as string)).error);
  if (assinante) {
    const id = assinante.id as string;
    conferir((await cliente.from('assinaturas').update({ situacao: 'cancelada', recorrente: false, mudanca_programada: null, cancelada_em: new Date().toISOString() }).eq('assinante_id', id).neq('situacao', 'cancelada')).error);
    conferir((await cliente.from('assinantes').update({ nome: NOME_CONTA_EXCLUIDA, foto_url: null, cpf_cnpj: null }).eq('id', id)).error);
  }

  // A senha antiga deixa de valer e o e-mail fica livre. A linha de `usuarios` é a última:
  // se algo falhar antes, repetir a exclusão com o mesmo e-mail continua do começo sem dano.
  conferir(
    (
      await cliente.auth.admin.updateUserById(alvo.id, {
        email: emailExcluido(alvo.id),
        email_confirm: true,
        password: `${crypto.randomUUID()}aA1!`,
        user_metadata: { nome: NOME_CONTA_EXCLUIDA, telefone: null, departamento: null },
        ban_duration: BLOQUEIO,
      })
    ).error,
  );
  conferir((await cliente.from('usuarios').update({ situacao: 'arquivado', email: emailExcluido(alvo.id), telefone: null }).eq('id', alvo.id)).error);
}

export async function mudarConta(operador: ContaAutenticada, usuarioId: string, acao: AcaoConta, motivo: string, confirmacao: string): Promise<void> {
  const cliente = clienteServidor();
  const { data, error } = await cliente.from('usuarios').select('id, email, tipo, situacao').eq('id', usuarioId).maybeSingle();
  conferir(error);
  const alvo = data as LinhaConta | null;
  const recusa = recusaDaAcao(alvo, operador.usuario.id, acao, confirmacao);
  if (recusa || !alvo) throw new ErroApi('DADOS_INVALIDOS', recusa ?? 'Esta conta não existe mais.');

  // O acesso cai primeiro, também na exclusão.
  await definirBloqueio(alvo.id, acao !== 'liberar');
  if (acao === 'excluir') {
    await excluir(alvo);
  } else {
    conferir((await cliente.from('administradores').update({ situacao: acao === 'liberar' ? 'ativo' : 'suspenso' }).eq('usuario_id', alvo.id)).error);
  }

  const passado: Record<AcaoConta, string> = { suspender: 'suspensa', liberar: 'liberada', excluir: 'excluída' };
  await registrarEvento({
    categoria: 'governanca',
    acao: `conta_${acao}`,
    ator: { id: operador.usuario.id, nome: operador.nome, perfil: operador.tipo },
    alvoUsuarioId: alvo.id,
    detalhe: `Conta ${passado[acao]} pelo ADM Master.`,
    dados: { tipo: alvo.tipo, motivo },
  });
}
