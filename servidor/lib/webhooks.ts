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
import { registrarTaxaDoPagamento, taxaDoPagamento } from './conciliacao';
import { ErroApi } from './erros';
import { registrar } from './log';
import { verificarLimite } from './limitacao';
import { liberarCompraExterna } from './liberacaoCompra';
import { aplicarSituacaoExterna } from './pagamentoConfirmacao';
import { liberarPedidoPorReferencia } from './pedidoSite';
import { aplicarSituacaoDaRecorrencia, encaminharCobranca } from './recorrencia';
import { conferirRepasseAVista, type SplitDaCobranca } from './repasse';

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
  payment?: {
    id?: string;
    status?: string;
    value?: number;
    netValue?: number;
    /** Checkout que originou o pagamento (cartão). */
    checkoutSession?: string;
    /** Link de pagamento que originou o pagamento (cartão sem endereço). */
    paymentLink?: string | null;
    /** Chave que enviamos na criação (PIX). */
    externalReference?: string;
    /** Valor já estornado, em reais, quando o evento é de estorno. */
    refundedValue?: number;
    /** Estornos registrados na cobrança (cada um em reais). */
    refunds?: Array<{ value?: number; status?: string }>;
    /** Cliente no Asaas (compras pelos links da página de vendas). */
    customer?: string;
    billingType?: string;
    subscription?: string | null;
    installment?: string | null;
    installmentNumber?: number | null;
    split?: SplitDaCobranca[] | null;
    /** Identificador do Pix que originou o pagamento. */
    pixQrCodeId?: string | null;
    pixAutomaticAuthorizationId?: string | null;
  };
  /** Autorização do Pix automático. */
  authorization?: { id?: string; status?: string };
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
  // O Asaas assina dezenas de eventos. Recusar os não interpretados faria o
  // provedor considerar a entrega falha e interromper a fila; aceitamos todos
  // os eventos bem formados e marcamos os desconhecidos como ignorados.
  if (typeof p.event !== 'string' || !/^[A-Z][A-Z0-9_]{2,80}$/.test(p.event)) {
    throw new ErroApi('DADOS_INVALIDOS', 'O aviso recebido não tem um tipo válido.');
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
  let pagamentoExterno = evento.payload.payment;
  // Evento de checkout se refere ao checkout, mesmo quando traz o pagamento junto.
  const idExterno = evento.evento.startsWith('CHECKOUT_')
    ? (evento.payload.checkout?.id ?? null)
    : (pagamentoExterno?.id ?? evento.payload.subscription?.id ?? transferencia.transfer?.id ?? null);
  const situacao = situacaoDoEvento(evento.evento);

  const transferenciaSituacao: Record<string, string> = {
    TRANSFER_DONE: 'concluido',
    TRANSFER_FAILED: 'falhou',
    TRANSFER_CANCELLED: 'cancelado',
    TRANSFER_PENDING: 'pendente',
  };
  if (transferenciaSituacao[evento.evento] && idExterno) {
    await cliente
      .from('saques')
      .update({ situacao: transferenciaSituacao[evento.evento], atualizado_em: new Date().toISOString() })
      .eq('id_externo', idExterno);
  }

  const concluir = async (status: 'DONE' | 'IGNORED'): Promise<void> => {
    const { error } = await cliente.from('asaas_eventos').update({ status, processado_em: new Date().toISOString() }).eq('id', evento.id);
    if (error) throw new ErroApi('INTERNO', 'Não foi possível concluir o evento.', { causa: error });
  };

  if (await aplicarSituacaoDaRecorrencia(evento.evento, { autorizacao: evento.payload.authorization?.id, assinatura: evento.payload.subscription?.id })) {
    return concluir('DONE');
  }
  // Cobrança mensal automática: do segundo mês em diante, cada cobrança é um pagamento próprio.
  if (pagamentoExterno && evento.evento.startsWith('PAYMENT_')) {
    const { caminho, referencia } = await encaminharCobranca(evento.evento, pagamentoExterno);
    if (caminho !== 'normal') return concluir(caminho === 'tratado' ? 'DONE' : 'IGNORED');
    if (referencia) pagamentoExterno = { ...pagamentoExterno, externalReference: referencia };
  }

  /**
   * Vínculos possíveis entre o aviso e a nossa cobrança: id externo direto, o
   * checkout que originou o pagamento do cartão ou a chave que enviamos no PIX.
   */
  async function acharCobranca(): Promise<{ id: string; id_externo: string; pagamento_id: string | null } | null> {
    const tentativas: Array<[string, string]> = [];
    const adicionar = (coluna: string, valor: string | null | undefined) => {
      if (valor && !tentativas.some(([c, v]) => c === coluna && v === valor)) tentativas.push([coluna, valor]);
    };
    adicionar('id_externo', idExterno);
    adicionar('id_externo', pagamentoExterno?.checkoutSession);
    adicionar('id_externo', evento.payload.checkout?.id);
    adicionar('id_externo', pagamentoExterno?.paymentLink);
    adicionar('chave_idempotencia', pagamentoExterno?.externalReference);
    for (const [coluna, valor] of tentativas) {
      const { data, error } = await cliente.from('pagamentos_gateway').select('id, id_externo, pagamento_id').eq(coluna, valor).maybeSingle();
      if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar a cobrança.', { causa: error });
      if (data) return data as { id: string; id_externo: string; pagamento_id: string | null };
    }
    return null;
  }

  // Compra direta na página de vendas: a conta e o pagamento nascem aqui, com a
  // confirmação do Asaas. Daí em diante o aviso segue o mesmo caminho do app.
  if (situacao === 'confirmado') {
    await liberarPedidoPorReferencia([idExterno, pagamentoExterno?.checkoutSession, evento.payload.checkout?.id, pagamentoExterno?.paymentLink, pagamentoExterno?.externalReference]);
  }

  let tratado = false;
  const cobranca = await acharCobranca();
  if (situacao && cobranca) {
    const { error } = await cliente
      .from('pagamentos_gateway')
      .update({ situacao, atualizado_em: new Date().toISOString() })
      .eq('id', cobranca.id);
    if (error) throw new ErroApi('INTERNO', 'Não foi possível atualizar o pagamento.', { causa: error });

    const pagamentoId = cobranca.pagamento_id ?? undefined;
    // O pagamento do cartão nasce com o id do checkout: guarda o id real da cobrança
    // (o mesmo que o Asaas usa em estornos) sem sobrescrever um id já correto.
    if (pagamentoExterno?.id && pagamentoId) {
      await cliente.from('pagamentos').update({ id_externo: pagamentoExterno.id }).eq('id', pagamentoId).eq('id_externo', cobranca.id_externo);
    }
    // Confirmação do pagamento chega aqui: ativa ou renova a assinatura uma única vez.
    if (pagamentoId && ['confirmado', 'expirado', 'cancelado', 'reembolsado', 'contestacao'].includes(situacao)) {
      // O total pode vir pronto ou só na lista de estornos, nunca somar os dois.
      const estornosListados = (pagamentoExterno?.refunds ?? []).map((r) => r.value).filter((v): v is number => typeof v === 'number');
      const valorEstornado = typeof pagamentoExterno?.refundedValue === 'number'
        ? Math.round(pagamentoExterno.refundedValue * 100)
        : estornosListados.length
          ? Math.round(estornosListados.reduce((soma, v) => soma + v, 0) * 100)
          : null;
      await aplicarSituacaoExterna(
        pagamentoId,
        situacao,
        situacao === 'reembolsado' ? { valorCentavos: valorEstornado, idExterno: pagamentoExterno?.id ?? null } : undefined,
      );
      tratado = true;
    }
    // A taxa é informativa: uma falha aqui nunca impede a liberação do acesso.
    const taxa = situacao === 'confirmado' ? taxaDoPagamento(cobranca.id_externo, evento.evento, pagamentoExterno) : null;
    if (taxa) {
      await registrarTaxaDoPagamento(taxa).catch(() => registrar('aviso', 'taxa_nao_registrada', { evento_id: evento.asaas_event_id }));
    }
    if (evento.evento === 'PAYMENT_CONFIRMED' && pagamentoId && pagamentoExterno?.id && !pagamentoExterno.installment) {
      await conferirRepasseAVista(pagamentoId, { id: pagamentoExterno.id, split: pagamentoExterno.split }).catch(() =>
        registrar('erro', 'repasse_nao_conferido', { evento_id: evento.asaas_event_id }),
      );
    }
  }

  // Compra pelos links da página de vendas: não há cobrança do app, então cria a
  // conta, ativa a assinatura e envia o acesso.
  if (!tratado && !cobranca && situacao === 'confirmado' && evento.evento.startsWith('PAYMENT_') && pagamentoExterno) {
    tratado = await liberarCompraExterna(pagamentoExterno);
  }

  if (tratado) {
    await registrarEvento({
      categoria: 'pagamento',
      acao: 'situacao_por_webhook',
      ator: { id: '', nome: 'Asaas', perfil: 'sistema' },
      resultado: 'sucesso',
      detalhe: `Aviso ${evento.evento} aplicado ao pagamento.`,
      dados: { evento_id: evento.asaas_event_id },
    });
  }

  await concluir(tratado ? 'DONE' : 'IGNORED');
}

/** Processa até um limite, reivindicando cada evento de forma atômica. */
export async function processarEventos(limite = 20): Promise<{ processados: number; falhas: number }> {
  const cliente = clienteServidor();
  // Evento reivindicado que morreu no meio (timeout da função) voltaria nunca:
  // devolve à fila o que está preso há mais de uma hora. O limite é folgado para
  // não reprocessar um evento que outra execução ainda está tratando.
  await cliente
    .from('asaas_eventos')
    .update({ status: 'PENDING' })
    .eq('status', 'PROCESSING')
    .lt('recebido_em', new Date(Date.now() - 60 * 60_000).toISOString());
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
