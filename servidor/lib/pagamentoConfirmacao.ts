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

type Dados = Record<string, unknown>;

const txt = (v: unknown): string => (typeof v === 'string' ? v : '');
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

/** Situações externas que encerram ou devolvem o pagamento, sem mexer na assinatura. */
export async function aplicarSituacaoExterna(pagamentoId: string, situacao: string): Promise<void> {
  if (situacao === 'confirmado') {
    await aplicarPagamentoConfirmado(pagamentoId);
    return;
  }
  // Estorno e contestação podem acontecer depois da confirmação; expiração e
  // cancelamento nunca desfazem um pagamento já confirmado.
  const de = situacao === 'reembolsado' || situacao === 'contestacao'
    ? ['iniciado', 'aguardando', 'processando', 'confirmado']
    : ['iniciado', 'aguardando', 'processando'];
  const { error } = await clienteServidor().from('pagamentos').update({ situacao }).eq('id', pagamentoId).in('situacao', de);
  conferir(error);
}
