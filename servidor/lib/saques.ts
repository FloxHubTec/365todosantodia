/**
 * Saques por transferência entre contas Asaas.
 *
 * Exige confirmação reforçada e limites. Idempotência pela chave: a mesma chave
 * devolve a operação já registrada, sem criar outra transferência.
 * A documentação do Asaas exige um mecanismo de segurança ativo na conta
 * (evento crítico, whitelist de IPs ou autorização externa) para contas criadas
 * a partir de 07/12/2026; isso é configuração externa e está pendente.
 */
import { registrarEvento } from './auditoria';
import { chamar, reais } from './asaas';
import { clienteServidor } from './clienteServidor';
import { ErroApi } from './erros';

export const LIMITE_SAQUE_CENTAVOS = 100_000;
export const LIMITE_DIARIO_CENTAVOS = 1_000_000;
/** Acima deste valor, o saque exige uma segunda aprovação (PD-163). */
export const LIMITE_APROVACAO_CENTAVOS = 50_000;
export const CONFIRMACAO_SAQUE = 'CONFIRMO';

export interface PedidoSaque {
  chaveIdempotencia: string;
  beneficiarioId: string;
  valorCentavos: number;
  solicitadoPor: string;
  confirmadoPor: string;
  confirmacao: string;
  /** Segunda aprovação, obrigatória acima de LIMITE_APROVACAO_CENTAVOS. */
  aprovadoPor?: string | null;
}

export function validarPedido(pedido: Partial<PedidoSaque>): string | null {
  if (typeof pedido.chaveIdempotencia !== 'string' || !/^[\w:.-]{16,200}$/.test(pedido.chaveIdempotencia)) return 'chave';
  if (typeof pedido.beneficiarioId !== 'string' || !/^[\w-]{36}$/.test(pedido.beneficiarioId)) return 'beneficiario';
  if (typeof pedido.valorCentavos !== 'number' || !Number.isInteger(pedido.valorCentavos) || pedido.valorCentavos <= 0) return 'valor';
  if (pedido.valorCentavos > LIMITE_SAQUE_CENTAVOS) return 'limite';
  if (!pedido.solicitadoPor?.trim() || !pedido.confirmadoPor?.trim()) return 'responsavel';
  if (pedido.confirmacao !== CONFIRMACAO_SAQUE) return 'confirmacao';
  // Acima de R$ 500,00, quem aprova não pode ser quem pediu nem quem confirmou.
  if (pedido.valorCentavos > LIMITE_APROVACAO_CENTAVOS) {
    const aprovador = pedido.aprovadoPor?.trim();
    if (!aprovador || aprovador === pedido.solicitadoPor.trim() || aprovador === pedido.confirmadoPor.trim()) return 'aprovacao';
  }
  return null;
}

export async function solicitarSaque(pedido: PedidoSaque): Promise<{
  id: string;
  idExterno: string;
  situacao: string;
}> {
  const motivo = validarPedido(pedido);
  if (motivo) throw new ErroApi('DADOS_INVALIDOS', `Revise o pedido de saque: ${motivo}.`);

  const cliente = clienteServidor();
  const { data: existente } = await cliente
    .from('saques')
    .select('id, id_externo, situacao')
    .eq('chave_idempotencia', pedido.chaveIdempotencia)
    .maybeSingle();
  if (existente) {
    return { id: existente.id as string, idExterno: (existente.id_externo as string | null) ?? '', situacao: existente.situacao as string };
  }

  const { data: beneficiario, error: erroBeneficiario } = await cliente
    .from('beneficiarios')
    .select('wallet_id, situacao')
    .eq('id', pedido.beneficiarioId)
    .maybeSingle();
  if (erroBeneficiario) throw new ErroApi('INTERNO', 'Não foi possível consultar o beneficiário.', { causa: erroBeneficiario });
  if (!beneficiario || beneficiario.situacao !== 'ativo') {
    throw new ErroApi('NAO_ENCONTRADO', 'Beneficiário não disponível para saque.');
  }

  const hoje = new Date();
  const inicioDia = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), hoje.getUTCDate())).toISOString();
  const { data: anteriores } = await cliente
    .from('saques')
    .select('valor_centavos')
    .gte('criado_em', inicioDia)
    .not('id_externo', 'is', null);
  const totalDoDia = (anteriores ?? []).reduce((soma, item) => soma + Number(item.valor_centavos), 0);
  if (totalDoDia + pedido.valorCentavos > LIMITE_DIARIO_CENTAVOS) {
    throw new ErroApi('LIMITE_EXCEDIDO', 'O limite diário de saques foi atingido.');
  }

  const { data: registro, error: erroRegistro } = await cliente
    .from('saques')
    .insert({
      beneficiario_id: pedido.beneficiarioId,
      valor_centavos: pedido.valorCentavos,
      chave_idempotencia: pedido.chaveIdempotencia,
      solicitado_por: pedido.solicitadoPor,
      confirmado_por: pedido.confirmadoPor,
      aprovado_por: pedido.aprovadoPor?.trim() || null,
      situacao: 'pendente',
    })
    .select('id')
    .single();
  if (erroRegistro || !registro) throw new ErroApi('INTERNO', 'Não foi possível registrar o saque.', { causa: erroRegistro });

  try {
    const transferencia = await chamar<{ id?: string; status?: string }>('POST', '/transfers', {
      value: reais(pedido.valorCentavos),
      walletId: beneficiario.wallet_id,
      externalReference: pedido.chaveIdempotencia,
    });
    if (!transferencia.id) throw new Error('provedor sem id');
    const { error } = await cliente
      .from('saques')
      .update({
        id_externo: transferencia.id,
        situacao: transferencia.status === 'DONE' ? 'concluido' : 'pendente',
        atualizado_em: new Date().toISOString(),
      })
      .eq('id', registro.id);
    if (error) throw error;

    await registrarEvento({
      categoria: 'financeiro',
      acao: 'saque_solicitado',
      ator: { id: '', nome: pedido.solicitadoPor, perfil: 'sistema' },
      detalhe: 'Saque solicitado com confirmação reforçada.',
      dados: { confirmado_por: pedido.confirmadoPor },
    });

    return { id: registro.id as string, idExterno: transferencia.id, situacao: transferencia.status ?? 'PENDING' };
  } catch (erro) {
    await cliente
      .from('saques')
      .update({ situacao: 'falhou', atualizado_em: new Date().toISOString() })
      .eq('id', registro.id);
    if (erro instanceof ErroApi) throw erro;
    throw new ErroApi('FALHA_PROVEDOR', 'O saque não pôde ser solicitado.', { causa: erro });
  }
}
