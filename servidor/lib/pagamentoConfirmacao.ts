/**
 * Efeito da confirmação de um pagamento na assinatura.
 *
 * Roda no servidor (webhook do provedor ou conferência manual), com chave de
 * serviço. É idempotente: a linha do pagamento é reivindicada antes de mudar a
 * assinatura, então evento repetido não estende o período duas vezes.
 */
import { clienteServidor } from './clienteServidor';
import { novaVigenciaDoCheckout, type OperacaoCheckout } from './checkout';
import { ErroApi } from './erros';
import { encerrarRecorrencias } from './recorrencia';

type Dados = Record<string, unknown>;

const txt = (v: unknown): string => (typeof v === 'string' ? v : '');
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const dataCivil = (iso: string): string => iso.slice(0, 10);

function conferir(error: unknown): void {
  if (error) throw new ErroApi('INTERNO', 'Não foi possível aplicar o pagamento.', { causa: error });
}

/**
 * Marca o pagamento como confirmado e aplica o efeito na assinatura.
 * Devolve false quando o pagamento não existe ou já estava confirmado.
 */
export async function aplicarPagamentoConfirmado(pagamentoId: string, agora: Date = new Date()): Promise<boolean> {
  const cliente = clienteServidor();
  const iso = agora.toISOString();

  // Reivindica a transição: só uma execução sai com a linha.
  const { data: pago, error: erroPagamento } = await cliente
    .from('pagamentos')
    .update({ situacao: 'confirmado', confirmado_em: iso })
    .eq('id', pagamentoId)
    .in('situacao', ['iniciado', 'aguardando', 'processando'])
    .select('*')
    .maybeSingle();
  conferir(erroPagamento);
  if (!pago) return false;

  const pagamento = pago as Dados;
  const condicoes = (pagamento.condicoes ?? {}) as Dados;
  const assinanteId = txt(pagamento.assinante_id);
  const planoId = txt(condicoes.planoId);
  const meses = Number(condicoes.meses ?? 1);
  const operacao = txt(pagamento.operacao) as OperacaoCheckout;

  // Cobrança antiga que só chegou agora: se outra mais nova já foi confirmada,
  // registra a duplicidade e não mexe na assinatura vigente.
  const { data: posterior, error: erroPosterior } = await cliente
    .from('pagamentos')
    .select('id')
    .eq('assinante_id', assinanteId)
    .neq('id', pagamentoId)
    .eq('situacao', 'confirmado')
    .gt('criado_em', txt(pagamento.criado_em))
    .limit(1);
  conferir(erroPosterior);
  if (posterior && posterior.length > 0) {
    const { error: erroDuplicado } = await cliente.from('historico_assinaturas').insert({
      assinante_id: assinanteId,
      tipo: 'pagamento_duplicado',
      pagamento_id: pagamentoId,
      motivo: 'Outro pagamento posterior já estava confirmado.',
    });
    conferir(erroDuplicado);
    return true;
  }

  const { data: atualLinha, error: erroAssinatura } = await cliente
    .from('assinaturas')
    .select('*')
    .eq('assinante_id', assinanteId)
    .order('criado_em', { ascending: false })
    .limit(1)
    .maybeSingle();
  conferir(erroAssinatura);
  const atual = (atualLinha ?? null) as Dados | null;

  const vigencia = novaVigenciaDoCheckout(
    operacao,
    atual ? { planoId: txt(atual.plano_id), situacao: txt(atual.situacao), vencimento: (atual.vencimento as string | null) ?? null } : null,
    meses,
    agora,
  );
  const historico = {
    assinante_id: assinanteId,
    plano_de: (atual?.plano_id as string | null) ?? null,
    plano_para: planoId || null,
    pagamento_id: pagamentoId,
  };

  // Troca de plano fica programada para o fim do período atual (PD-123).
  if (operacao === 'alteracao' && atual) {
    const { error } = await cliente
      .from('assinaturas')
      .update({ mudanca_programada: { planoId, aPartirDe: vigencia.inicio, pagamentoId, condicoes } })
      .eq('id', txt(atual.id));
    conferir(error);
    const { error: erroHistorico } = await cliente.from('historico_assinaturas').insert({ ...historico, tipo: 'alteracao_programada' });
    conferir(erroHistorico);
    // Quem pagou outro plano não continua com a mensalidade automática do anterior.
    await encerrarRecorrencias(assinanteId);
    return true;
  }

  const recorrente = condicoes.cobranca === 'recorrente' && (operacao === 'renovacao' ? atual?.recorrente === true : false);
  if (atual) {
    const { error } = await cliente
      .from('assinaturas')
      .update({
        plano_id: planoId || atual.plano_id,
        situacao: 'ativa',
        // Renovação mantém o início original; as demais começam no novo período.
        inicio: operacao === 'renovacao' ? atual.inicio : dataCivil(vigencia.inicio),
        vencimento: dataCivil(vigencia.vencimento),
        recorrente,
        cancelada_em: null,
        reativada_em: operacao === 'reativacao' ? iso : ((atual.reativada_em as string | null) ?? null),
        condicoes,
        mudanca_programada: null,
      })
      .eq('id', txt(atual.id));
    conferir(error);
  } else {
    const { error } = await cliente.from('assinaturas').insert({
      assinante_id: assinanteId,
      plano_id: planoId,
      situacao: 'ativa',
      inicio: dataCivil(vigencia.inicio),
      vencimento: dataCivil(vigencia.vencimento),
      recorrente: false,
      condicoes,
    });
    conferir(error);
  }

  const { error: erroHistorico } = await cliente.from('historico_assinaturas').insert({ ...historico, tipo: operacao });
  conferir(erroHistorico);
  return true;
}

/**
 * Junta o estorno já confirmado pelo provedor ao pedido de reembolso existente.
 * Puro para poder ser conferido em teste sem banco.
 */
export function reembolsoEstornado(atual: Record<string, unknown> | null, valorCentavos: number, iso: string, idExterno: string | null): Record<string, unknown> {
  const anterior = (atual ?? {}) as Record<string, unknown>;
  return {
    ...anterior,
    solicitadaEm: txt(anterior.solicitadaEm) || iso,
    motivo: anterior.motivo ?? null,
    situacao: 'aprovado',
    origem: anterior.origem ?? 'equipe',
    valorSolicitadoCentavos: anterior.valorSolicitadoCentavos ?? valorCentavos,
    valorAprovadoCentavos: valorCentavos,
    decididoEm: iso,
    decididoPor: txt(anterior.decididoPor) || 'Asaas',
    justificativa: txt(anterior.justificativa) || 'Estorno executado no provedor de pagamento.',
    estorno: { situacao: 'concluido', idExterno, concluidoEm: iso },
  };
}

/**
 * Cancela a assinatura quando o pagamento estornado é o que sustenta o período
 * atual: o último efeito aplicado veio dele e não há outro pagamento depois.
 */
async function cancelarAssinaturaSeVigente(pagamento: Dados, iso: string): Promise<void> {
  const cliente = clienteServidor();
  const assinanteId = txt(pagamento.assinante_id);
  if (!assinanteId) return;
  const { data: ultimo, error } = await cliente
    .from('historico_assinaturas')
    .select('pagamento_id')
    .eq('assinante_id', assinanteId)
    .in('tipo', ['contratacao', 'renovacao', 'reativacao', 'alteracao_programada'])
    .order('em', { ascending: false })
    .limit(1)
    .maybeSingle();
  conferir(error);
  if (!ultimo || ultimo.pagamento_id !== pagamento.id) return;

  const { data: assinatura, error: erroAssinatura } = await cliente
    .from('assinaturas')
    .select('id')
    .eq('assinante_id', assinanteId)
    .eq('situacao', 'ativa')
    .order('criado_em', { ascending: false })
    .limit(1)
    .maybeSingle();
  conferir(erroAssinatura);
  if (!assinatura) return;

  const { data: cancelada, error: erroCancelar } = await cliente
    .from('assinaturas')
    .update({ situacao: 'cancelada', cancelada_em: iso, mudanca_programada: null })
    .eq('id', assinatura.id)
    .eq('situacao', 'ativa')
    .select('id')
    .maybeSingle();
  conferir(erroCancelar);
  if (!cancelada) return;
  await encerrarRecorrencias(assinanteId);

  const { error: erroHistorico } = await cliente.from('historico_assinaturas').insert({
    assinante_id: assinanteId,
    tipo: 'cancelamento_por_estorno',
    pagamento_id: txt(pagamento.id),
    motivo: 'Estorno confirmado pelo provedor do pagamento vigente.',
  });
  conferir(erroHistorico);
}

export interface EstornoAplicado {
  valorCentavos?: number | null;
  idExterno?: string | null;
  quando?: Date;
}

/** Situações externas que encerram ou devolvem o pagamento. */
export async function aplicarSituacaoExterna(pagamentoId: string, situacao: string, estorno?: EstornoAplicado): Promise<void> {
  if (situacao === 'confirmado') {
    await aplicarPagamentoConfirmado(pagamentoId);
    return;
  }
  const cliente = clienteServidor();
  const iso = (estorno?.quando ?? new Date()).toISOString();

  if (situacao === 'reembolsado') {
    // Reivindica a transição: evento repetido não cancela a assinatura duas vezes.
    const { data, error } = await cliente
      .from('pagamentos')
      .update({ situacao })
      .eq('id', pagamentoId)
      .in('situacao', ['iniciado', 'aguardando', 'processando', 'confirmado'])
      .select('*')
      .maybeSingle();
    conferir(error);
    if (!data) return;
    const pagamento = data as Dados;
    const valor = estorno?.valorCentavos ?? num(pagamento.valor_centavos) ?? 0;
    const { error: erroReembolso } = await cliente
      .from('pagamentos')
      .update({ reembolso: reembolsoEstornado((pagamento.reembolso as Dados | null) ?? null, valor, iso, estorno?.idExterno ?? (txt(pagamento.id_externo) || null)) })
      .eq('id', pagamentoId);
    conferir(erroReembolso);
    await cancelarAssinaturaSeVigente(pagamento, iso);
    return;
  }

  // Contestação pode acontecer depois da confirmação; expiração e cancelamento
  // nunca desfazem um pagamento já confirmado.
  const de = situacao === 'contestacao'
    ? ['iniciado', 'aguardando', 'processando', 'confirmado']
    : ['iniciado', 'aguardando', 'processando'];
  const { error } = await cliente.from('pagamentos').update({ situacao }).eq('id', pagamentoId).in('situacao', de);
  conferir(error);
}
