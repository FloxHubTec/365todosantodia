/**
 * Cobrança mensal automática: Pix automático e cartão recorrente.
 *
 * A primeira cobrança segue o caminho normal da compra na página de vendas. As seguintes
 * chegam pelo aviso do Asaas, viram um pagamento próprio e somam um período ao acesso.
 * Cada cobrança do Asaas vale uma vez só, mesmo que o aviso chegue repetido.
 */
import { cancelarAssinaturaExterna, cancelarAutorizacaoPix, consultarAssinaturaExterna, consultarAutorizacaoPix } from './asaas';
import { operacaoDoCheckout } from './checkout';
import { carteiraDaFloxhub } from './clienteGateway';
import { clienteServidor } from './clienteServidor';
import { ErroApi } from './erros';
import { registrar } from './log';
import { aplicarPagamentoConfirmado } from './pagamentoConfirmacao';
import { anotarRepasseDevido, repasseDaVenda, repasseNaCobranca, type SplitDaCobranca } from './repasse';

type Dados = Record<string, unknown>;

export interface Recorrencia {
  id: string;
  pedido_id: string;
  assinante_id: string | null;
  metodo: 'pix' | 'cartao';
  valor_centavos: number;
  condicoes: Dados;
  autorizacao_externa: string | null;
  assinatura_externa: string | null;
  cliente_externo: string | null;
  conciliacao: string | null;
  primeira_cobranca: string | null;
  situacao: string;
}

export interface CobrancaRecorrente {
  id?: string;
  value?: number;
  customer?: string;
  billingType?: string;
  checkoutSession?: string | null;
  externalReference?: string | null;
  subscription?: string | null;
  pixQrCodeId?: string | null;
  pixAutomaticAuthorizationId?: string | null;
  split?: SplitDaCobranca[] | null;
}

const PAGOS = ['PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const agora = (): string => new Date().toISOString();

function conferir(error: unknown): void {
  if (error) throw new ErroApi('INTERNO', 'Não foi possível atualizar a cobrança automática.', { causa: error });
}

async function buscar(coluna: string, valor: string | null | undefined): Promise<Recorrencia | null> {
  if (!valor) return null;
  const { data, error } = await clienteServidor().from('recorrencias').select('*').eq(coluna, valor).maybeSingle();
  conferir(error);
  return data as Recorrencia | null;
}

/** Pedido da página que abriu este checkout do cartão. */
async function pedidoDoCheckout(checkout: string | null | undefined): Promise<string | null> {
  if (!checkout) return null;
  const { data, error } = await clienteServidor().from('pedidos_site').select('id').eq('id_externo', checkout).maybeSingle();
  conferir(error);
  return (data?.id as string | undefined) ?? null;
}

/**
 * Último recurso para o primeiro Pix da autorização, que chega sem a nossa referência:
 * mesmo cliente, mesmo valor e ainda sem nenhum pagamento.
 */
async function primeiroPixDoCliente(c: CobrancaRecorrente): Promise<Recorrencia | null> {
  if (c.billingType !== 'PIX' || c.externalReference || c.subscription || !c.customer || typeof c.value !== 'number') return null;
  const { data, error } = await clienteServidor()
    .from('recorrencias')
    .select('*')
    .eq('cliente_externo', c.customer)
    .eq('metodo', 'pix')
    .eq('valor_centavos', Math.round(c.value * 100))
    .is('primeira_cobranca', null)
    .order('criado_em', { ascending: false })
    .limit(1)
    .maybeSingle();
  conferir(error);
  return data as Recorrencia | null;
}

async function recorrenciaDaCobranca(c: CobrancaRecorrente): Promise<Recorrencia | null> {
  const pedido = c.externalReference?.startsWith('site:') ? c.externalReference.slice(5) : '';
  return (
    (await buscar('assinatura_externa', c.subscription)) ??
    (await buscar('autorizacao_externa', c.pixAutomaticAuthorizationId)) ??
    (await buscar('conciliacao', c.pixQrCodeId)) ??
    (await buscar('primeira_cobranca', c.id)) ??
    (UUID.test(pedido) ? await buscar('pedido_id', pedido) : null) ??
    (await buscar('pedido_id', await pedidoDoCheckout(c.checkoutSession))) ??
    (await primeiroPixDoCliente(c))
  );
}

export async function registrarRecorrencia(r: Pick<Recorrencia, 'pedido_id' | 'metodo' | 'valor_centavos' | 'condicoes'> & Partial<Recorrencia>): Promise<void> {
  conferir((await clienteServidor().from('recorrencias').insert(r)).error);
}

/** Liga a recorrência à assinatura do app quando o acesso e a autorização já existem, em qualquer ordem. */
async function consolidar(id: string): Promise<void> {
  const cliente = clienteServidor();
  const r = await buscar('id', id);
  if (!r?.assinante_id || r.situacao !== 'ativa') return;
  const { data: atual, error } = await cliente.from('assinaturas').select('id').eq('assinante_id', r.assinante_id).order('criado_em', { ascending: false }).limit(1).maybeSingle();
  conferir(error);
  if (atual) conferir((await cliente.from('assinaturas').update({ recorrente: true }).eq('id', atual.id)).error);
  // Quem contrata de novo fica só com a autorização mais nova: ninguém paga dois meses no mesmo mês.
  await encerrarRecorrencias(r.assinante_id, r.id);
}

/** Primeiro pagamento aprovado: guarda de quem é. No cartão, a cobrança mensal já está valendo. */
export async function vincularRecorrencia(pedidoId: string, assinanteId: string): Promise<void> {
  const r = await buscar('pedido_id', pedidoId);
  if (!r) return;
  const ativar = r.metodo === 'cartao' && r.situacao === 'aguardando';
  conferir(
    (await clienteServidor().from('recorrencias').update({ assinante_id: assinanteId, ...(ativar ? { situacao: 'ativa' } : {}), atualizado_em: agora() }).eq('id', r.id)).error,
  );
  await consolidar(r.id);
}

async function renovar(r: Recorrencia, cobranca: CobrancaRecorrente & { id: string }): Promise<void> {
  const cliente = clienteServidor();
  if (!r.assinante_id) throw new ErroApi('INTERNO', 'Cobrança automática sem assinante.');
  const chave = `recorrencia:${cobranca.id}`;
  const valor = typeof cobranca.value === 'number' ? Math.round(cobranca.value * 100) : r.valor_centavos;
  const { data: atual, error } = await cliente
    .from('assinaturas')
    .select('plano_id, situacao, vencimento')
    .eq('assinante_id', r.assinante_id)
    .order('criado_em', { ascending: false })
    .limit(1)
    .maybeSingle();
  conferir(error);
  const operacao = operacaoDoCheckout(
    atual ? { planoId: atual.plano_id as string, situacao: atual.situacao as string, vencimento: (atual.vencimento as string | null) ?? null } : null,
    String(r.condicoes.planoId ?? ''),
  );
  const id = crypto.randomUUID();
  const { error: erroPagamento } = await cliente.from('pagamentos').insert({
    id,
    codigo: `PG-${id.slice(0, 8).toUpperCase()}`,
    assinante_id: r.assinante_id,
    // O mês pago sempre soma ao acesso atual, nunca fica programado para depois.
    operacao: operacao === 'alteracao' ? 'renovacao' : operacao,
    condicoes: { ...r.condicoes, valorCentavos: valor },
    metodo: r.metodo,
    parcelas: 1,
    valor_centavos: valor,
    situacao: 'aguardando',
    id_externo: cobranca.id,
    chave_idempotencia: chave,
  });
  if (erroPagamento && (erroPagamento as { code?: string }).code !== '23505') conferir(erroPagamento);
  // Aviso repetido: continua do ponto em que o anterior parou.
  const { data: pagamento, error: erroLeitura } = await cliente.from('pagamentos').select('id').eq('chave_idempotencia', chave).single();
  conferir(erroLeitura);
  const pagamentoId = (pagamento as { id: string }).id;
  // Com esta linha, estorno e contestação do mês encontram o pagamento certo.
  conferir(
    (
      await cliente.from('pagamentos_gateway').upsert(
        { pagamento_id: pagamentoId, id_externo: cobranca.id, metodo: r.metodo, valor_centavos: valor, situacao: 'confirmado', chave_idempotencia: chave },
        { onConflict: 'chave_idempotencia', ignoreDuplicates: true },
      )
    ).error,
  );
  const novo = await aplicarPagamentoConfirmado(pagamentoId);
  if (!novo) return;
  await consolidar(r.id);
  await anotarRepasse(pagamentoId, valor, r.condicoes.meses, cobranca.split).catch(() => registrar('erro', 'repasse_nao_conferido', { pagamento_id: pagamentoId }));
}

/** Mês cobrado sem a divisão automática: a parte da FloxHub fica anotada, como nas outras vendas. */
async function anotarRepasse(pagamentoId: string, valorCentavos: number, meses: unknown, split: SplitDaCobranca[] | null | undefined): Promise<void> {
  const [{ splitValorFixoCentavos: esperado }, carteira] = await Promise.all([repasseDaVenda({ id: pagamentoId, valorCentavos, meses }), carteiraDaFloxhub()]);
  if (esperado === null || !carteira) return;
  const falta = esperado - repasseNaCobranca(split, carteira);
  if (falta <= 0) return;
  await anotarRepasseDevido(pagamentoId, falta, 'Renovação mensal cobrada sem o repasse da FloxHub, a acertar.');
}

/**
 * Decide o caminho do aviso de uma cobrança.
 * - `normal` com referência: primeira cobrança (ou nenhuma recorrência), segue o fluxo da compra.
 * - `tratado`: renovação aplicada.
 * - `ignorado`: aviso de um mês ainda não pago; não pode tocar no pagamento de outro mês.
 */
export async function encaminharCobranca(evento: string, c: CobrancaRecorrente): Promise<{ caminho: 'normal' | 'tratado' | 'ignorado'; referencia?: string }> {
  if (!c.id) return { caminho: 'normal' };
  const r = await recorrenciaDaCobranca(c);
  if (!r) return { caminho: 'normal' };
  const cliente = clienteServidor();
  const pago = PAGOS.includes(evento);
  const primeira = { caminho: 'normal' as const, referencia: `site:${r.pedido_id}` };

  if (c.subscription && !r.assinatura_externa) {
    conferir((await cliente.from('recorrencias').update({ assinatura_externa: c.subscription, atualizado_em: agora() }).eq('id', r.id)).error);
  }
  if (r.primeira_cobranca === c.id) return primeira;
  if (!r.primeira_cobranca && pago) {
    const { data, error } = await cliente.from('recorrencias').update({ primeira_cobranca: c.id, atualizado_em: agora() }).eq('id', r.id).is('primeira_cobranca', null).select('id').maybeSingle();
    conferir(error);
    if (data) return primeira;
  }
  if (pago) {
    await renovar((await buscar('id', r.id)) ?? r, { ...c, id: c.id });
    return { caminho: 'tratado' };
  }
  // Estorno e contestação de um mês já pago têm cobrança própria e seguem o caminho normal.
  const { data: propria, error } = await cliente.from('pagamentos_gateway').select('id').eq('id_externo', c.id).maybeSingle();
  conferir(error);
  return { caminho: propria ? 'normal' : 'ignorado' };
}

const FIM: Record<string, string> = {
  SUBSCRIPTION_DELETED: 'cancelada',
  SUBSCRIPTION_INACTIVATED: 'cancelada',
  PIX_AUTOMATIC_RECURRING_AUTHORIZATION_CANCELLED: 'cancelada',
  PIX_AUTOMATIC_RECURRING_AUTHORIZATION_EXPIRED: 'cancelada',
  PIX_AUTOMATIC_RECURRING_AUTHORIZATION_REFUSED: 'recusada',
};

/** Autorização confirmada, recusada ou cancelada, inclusive pela pessoa no aplicativo do banco. */
export async function aplicarSituacaoDaRecorrencia(evento: string, externo: { autorizacao?: string | null; assinatura?: string | null }): Promise<boolean> {
  const ativada = evento === 'PIX_AUTOMATIC_RECURRING_AUTHORIZATION_ACTIVATED';
  const fim = FIM[evento];
  if (!ativada && !fim) return false;
  const r = (await buscar('autorizacao_externa', externo.autorizacao)) ?? (await buscar('assinatura_externa', externo.assinatura));
  if (!r) return false;
  const { data, error } = await clienteServidor()
    .from('recorrencias')
    .update({ situacao: ativada ? 'ativa' : fim, atualizado_em: agora() })
    .eq('id', r.id)
    .in('situacao', ativada ? ['aguardando'] : ['aguardando', 'ativa', 'cancelando'])
    .select('id')
    .maybeSingle();
  conferir(error);
  if (!data) return true;
  if (ativada) await consolidar(r.id);
  else if (r.assinante_id) await desligarNaAssinatura(r.assinante_id);
  return true;
}

/** O acesso continua até o vencimento; só a renovação sozinha deixa de aparecer. */
async function desligarNaAssinatura(assinanteId: string): Promise<void> {
  const cliente = clienteServidor();
  const { data, error } = await cliente.from('recorrencias').select('id').eq('assinante_id', assinanteId).eq('situacao', 'ativa').limit(1);
  conferir(error);
  if (data?.length) return;
  conferir((await cliente.from('assinaturas').update({ recorrente: false }).eq('assinante_id', assinanteId)).error);
}

async function cancelarNoProvedor(r: Recorrencia): Promise<void> {
  if (r.autorizacao_externa) await cancelarAutorizacaoPix(r.autorizacao_externa);
  if (r.assinatura_externa) await cancelarAssinaturaExterna(r.assinatura_externa);
  if (!r.autorizacao_externa && !r.assinatura_externa) throw new ErroApi('INTERNO', 'Cobrança automática ainda sem identificação no provedor.');
  conferir((await clienteServidor().from('recorrencias').update({ situacao: 'cancelada', atualizado_em: agora() }).eq('id', r.id)).error);
}

async function emVigor(assinanteId: string): Promise<Recorrencia[]> {
  const { data, error } = await clienteServidor().from('recorrencias').select('*').eq('assinante_id', assinanteId).in('situacao', ['aguardando', 'ativa', 'cancelando']);
  conferir(error);
  return (data ?? []) as Recorrencia[];
}

/** Pedido da própria pessoa ou exclusão da conta: só termina bem se o Asaas confirmar o cancelamento. */
export async function cancelarRecorrencias(assinanteId: string): Promise<void> {
  for (const r of await emVigor(assinanteId)) await cancelarNoProvedor(r);
  await desligarNaAssinatura(assinanteId);
}

/** Cancelamento sem ninguém esperando na tela: se o Asaas falhar, a rotina automática tenta de novo. */
export async function encerrarRecorrencias(assinanteId: string, exceto?: string): Promise<void> {
  for (const r of (await emVigor(assinanteId)).filter((x) => x.id !== exceto)) {
    conferir((await clienteServidor().from('recorrencias').update({ situacao: 'cancelando', atualizado_em: agora() }).eq('id', r.id)).error);
    await cancelarNoProvedor(r).catch(() => registrar('erro', 'recorrencia_nao_cancelada', { recorrencia_id: r.id }));
  }
  if (!exceto) await desligarNaAssinatura(assinanteId);
}

/**
 * Reforço dos avisos: confirma no Asaas as autorizações pendentes e, uma vez por dia, as que
 * estão valendo. Assim um cancelamento feito no banco aparece no app mesmo sem o aviso.
 */
export async function conferirRecorrencias(): Promise<void> {
  const umDiaAtras = new Date(Date.now() - 86_400_000).toISOString();
  const { data, error } = await clienteServidor()
    .from('recorrencias')
    .select('*')
    .not('assinante_id', 'is', null)
    .or(`situacao.eq.aguardando,and(situacao.eq.ativa,conferida_em.lt.${umDiaAtras})`)
    .order('conferida_em')
    .limit(10);
  conferir(error);
  for (const r of (data ?? []) as Recorrencia[]) {
    try {
      conferir((await clienteServidor().from('recorrencias').update({ conferida_em: agora() }).eq('id', r.id)).error);
      if (r.autorizacao_externa) {
        const a = await consultarAutorizacaoPix(r.autorizacao_externa);
        if (a.assinatura && !r.assinatura_externa) conferir((await clienteServidor().from('recorrencias').update({ assinatura_externa: a.assinatura }).eq('id', r.id)).error);
        const evento = { ACTIVE: 'ACTIVATED', CANCELLED: 'CANCELLED', EXPIRED: 'EXPIRED', REFUSED: 'REFUSED' }[a.situacao];
        if (evento) await aplicarSituacaoDaRecorrencia(`PIX_AUTOMATIC_RECURRING_AUTHORIZATION_${evento}`, { autorizacao: r.autorizacao_externa });
      } else if (r.assinatura_externa && (await consultarAssinaturaExterna(r.assinatura_externa)).encerrada) {
        await aplicarSituacaoDaRecorrencia('SUBSCRIPTION_INACTIVATED', { assinatura: r.assinatura_externa });
      }
    } catch {
      registrar('aviso', 'recorrencia_nao_conferida', { recorrencia_id: r.id });
    }
  }
}

export async function retentarCancelamentos(): Promise<number> {
  const { data, error } = await clienteServidor().from('recorrencias').select('*').eq('situacao', 'cancelando').limit(20);
  conferir(error);
  let feitos = 0;
  for (const r of (data ?? []) as Recorrencia[]) {
    try {
      await cancelarNoProvedor(r);
      feitos++;
    } catch {
      registrar('erro', 'recorrencia_nao_cancelada', { recorrencia_id: r.id });
    }
  }
  return feitos;
}
