/**
 * Recebimento e processamento dos webhooks do Asaas.
 *
 * Fluxo recomendado pela documentação: validar o header, persistir pelo id com
 * chave única, responder 200 e processar depois com reivindicação atômica.
 * O efeito no banco e a marcação DONE acontecem juntos, para serem idempotentes.
 */
import { registrarEvento } from './auditoria';
import { clienteServidor } from './clienteServidor';
import { obterSegredo } from './cofre';
import { ErroApi } from './erros';
import { verificarLimite } from './limitacao';
import { aplicarSituacaoExterna } from './pagamentoConfirmacao';

export const EVENTOS_ACEITOS = [
  'PAYMENT_CREATED',
  'PAYMENT_CONFIRMED',
  'PAYMENT_RECEIVED',
  'PAYMENT_OVERDUE',
  'PAYMENT_DELETED',
  'PAYMENT_REFUNDED',
  'PAYMENT_CHARGEBACK_REQUESTED',
  'PAYMENT_SPLIT_DONE',
  'SUBSCRIPTION_CREATED',
  'SUBSCRIPTION_CANCELED',
  'SUBSCRIPTION_SPLIT_DIVERGENCE_BLOCK',
  'SUBSCRIPTION_SPLIT_DIVERGENCE_BLOCK_FINISHED',
  'TRANSFER_PENDING',
  'TRANSFER_DONE',
  'TRANSFER_FAILED',
  'TRANSFER_CANCELLED',
  'CHECKOUT_CREATED',
  'CHECKOUT_PAID',
  'CHECKOUT_CANCELED',
  'CHECKOUT_EXPIRED',
] as const;

export type EventoAceito = (typeof EVENTOS_ACEITOS)[number];

export interface PayloadWebhook {
  id: string;
  event: string;
  dateCreated?: string;
  payment?: { id?: string; status?: string; value?: number; netValue?: number };
  subscription?: { id?: string; status?: string };
  checkout?: { id?: string; status?: string };
}

export function validarPayload(dados: unknown): PayloadWebhook {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new ErroApi('DADOS_INVALIDOS', 'O aviso recebido não tem o formato esperado.');
  }
  const p = dados as Record<string, unknown>;
  if (typeof p.id !== 'string' || !/^[\w&]{8,255}$/.test(p.id)) {
    throw new ErroApi('DADOS_INVALIDOS', 'O aviso recebido não tem identificador.');
  }
  if (typeof p.event !== 'string' || !(EVENTOS_ACEITOS as readonly string[]).includes(p.event)) {
    throw new ErroApi('DADOS_INVALIDOS', 'Este tipo de aviso não é tratado.');
  }
  return p as unknown as PayloadWebhook;
}

export async function validarToken(cabecalho: string | null): Promise<void> {
  const esperado = await obterSegredo('asaas', 'webhook_token');
  if (!esperado || cabecalho !== esperado) {
    throw new ErroApi('NAO_AUTENTICADO', 'Aviso não autorizado.');
  }
  if (!verificarLimite('webhook', 'asaas', 300, 60_000).permitido) {
    throw new ErroApi('LIMITE_EXCEDIDO', 'Muitos avisos recebidos.');
  }
}

export async function persistirEvento(dados: PayloadWebhook): Promise<{ duplicado: boolean }> {
  const { data, error } = await clienteServidor()
    .from('asaas_eventos')
    .upsert(
      {
        asaas_event_id: dados.id,
        evento: dados.event,
        payload: dados as unknown as Record<string, unknown>,
        status: 'PENDING',
      },
      { onConflict: 'asaas_event_id', ignoreDuplicates: true },
    )
    .select('id')
    .maybeSingle();
  if (error) throw new ErroApi('INTERNO', 'Não foi possível guardar o aviso recebido.', { causa: error });
  return { duplicado: data === null };
}

/** Traduz o evento para a situação interna do pagamento. */
export function situacaoDoEvento(evento: string): string | null {
  switch (evento) {
    case 'TRANSFER_DONE':
    case 'TRANSFER_FAILED':
    case 'TRANSFER_CANCELLED':
    case 'TRANSFER_PENDING':
      return 'transferencia';
    case 'PAYMENT_CONFIRMED':
    case 'PAYMENT_RECEIVED':
    case 'CHECKOUT_PAID':
      return 'confirmado';
    case 'PAYMENT_OVERDUE':
    case 'CHECKOUT_EXPIRED':
      return 'expirado';
    case 'PAYMENT_DELETED':
    case 'CHECKOUT_CANCELED':
      return 'cancelado';
    case 'PAYMENT_REFUNDED':
      return 'reembolsado';
    case 'PAYMENT_CHARGEBACK_REQUESTED':
      return 'contestacao';
    case 'PAYMENT_SPLIT_DONE':
      return 'split_liquidado';
    default:
      return null;
  }
}

/** Processa um evento já reivindicado, tudo em uma única operação de efeito. */
export async function aplicarEvento(evento: {
  id: string;
  asaas_event_id: string;
  evento: string;
  payload: PayloadWebhook;
}): Promise<void> {
  const cliente = clienteServidor();
  const transferencia = evento.payload as unknown as { transfer?: { id?: string } };
  // Evento de checkout se refere ao checkout, mesmo quando traz o pagamento junto.
  const idExterno = evento.evento.startsWith('CHECKOUT_')
    ? (evento.payload.checkout?.id ?? null)
    : (evento.payload.payment?.id ?? evento.payload.subscription?.id ?? transferencia.transfer?.id ?? null);
  const situacao = situacaoDoEvento(evento.evento);

  const transferenciaSituacao: Record<string, string> = {
    TRANSFER_DONE: 'concluido',
    TRANSFER_FAILED: 'falhou',
    TRANSFER_CANCELLED: 'cancelado',
    TRANSFER_PENDING: 'pendente',
  };
  if (situacao && idExterno) {
    const { error } = await cliente
      .from('pagamentos_gateway')
      .update({ situacao, atualizado_em: new Date().toISOString() })
      .eq('id_externo', idExterno);
    if (error) throw new ErroApi('INTERNO', 'Não foi possível atualizar o pagamento.', { causa: error });

    if (transferenciaSituacao[evento.evento]) {
      await cliente
        .from('saques')
        .update({ situacao: transferenciaSituacao[evento.evento], atualizado_em: new Date().toISOString() })
        .eq('id_externo', idExterno);
    }

    // Confirmação do pagamento chega aqui: ativa ou renova a assinatura uma única vez.
    if (['confirmado', 'expirado', 'cancelado', 'reembolsado', 'contestacao'].includes(situacao)) {
      const { data: gateway } = await cliente.from('pagamentos_gateway').select('pagamento_id').eq('id_externo', idExterno).maybeSingle();
      const pagamentoId = gateway?.pagamento_id as string | undefined;
      if (pagamentoId) await aplicarSituacaoExterna(pagamentoId, situacao);
    }

    await registrarEvento({
      categoria: 'pagamento',
      acao: 'situacao_por_webhook',
      ator: { id: '', nome: 'Asaas', perfil: 'sistema' },
      resultado: 'sucesso',
      detalhe: `Aviso ${evento.evento} aplicado ao pagamento.`,
      dados: { evento_id: evento.asaas_event_id },
    });
  }

  const { error: erroStatus } = await cliente
    .from('asaas_eventos')
    .update({ status: situacao || idExterno ? 'DONE' : 'IGNORED', processado_em: new Date().toISOString() })
    .eq('id', evento.id);
  if (erroStatus) throw new ErroApi('INTERNO', 'Não foi possível concluir o evento.', { causa: erroStatus });
}

/** Processa até um limite, reivindicando cada evento de forma atômica. */
export async function processarEventos(limite = 20): Promise<{ processados: number; falhas: number }> {
  const cliente = clienteServidor();
  let processados = 0;
  let falhas = 0;
  for (let i = 0; i < limite; i++) {
    const { data, error } = await cliente.rpc('reivindicar_evento_asaas');
    if (error || !data || data.length === 0) break;
    const linha = data[0] as { id: string; asaas_event_id: string; evento: string; payload: PayloadWebhook };
    try {
      await aplicarEvento(linha);
      processados++;
    } catch {
      falhas++;
      await cliente
        .from('asaas_eventos')
        .update({ status: 'FAILED', processado_em: new Date().toISOString() })
        .eq('id', linha.id);
    }
  }
  return { processados, falhas };
}
