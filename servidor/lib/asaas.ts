/**
 * Cliente do Asaas no servidor.
 *
 * A URL e a chave vêm do cofre de credenciais do servidor ou da variável de
 * ambiente equivalente. Sandbox por padrão.
 * Todo valor interno é centavos; a conversão para reais acontece aqui, uma vez.
 */
import { exigirVariavel, variavelOpcional } from './ambiente';
import { registrarEvento } from './auditoria';
import { valoresEfetivos } from './cofre';
import { ErroApi } from './erros';
import { registrar } from './log';

export interface CobrancaCriada {
  idExterno: string;
  situacao: string;
}

export interface AssinaturaCriada {
  idExterno: string;
  situacao: string;
}

export function reais(centavos: number): number {
  return Math.round(centavos) / 100;
}

/** Endereço da API sempre com a versão: salvar sem `/v3` não pode virar 404. */
export function normalizarBase(url: string): string {
  const limpa = url.trim().replace(/\/+$/, '');
  return /\/v\d+$/.test(limpa) ? limpa : `${limpa}/v3`;
}

export const ehSandbox = (baseUrl: string): boolean => baseUrl.includes('sandbox');

/** Ambiente em vigor, decidido pela credencial. Nunca pelo navegador. */
export async function ambienteAsaas(): Promise<'sandbox' | 'producao'> {
  const { baseUrl } = await credenciais();
  return ehSandbox(baseUrl) ? 'sandbox' : 'producao';
}

/** Credencial em vigor: cofre do administrador primeiro, ambiente depois. */
async function credenciais(): Promise<{ baseUrl: string; chave: string }> {
  const valores = await valoresEfetivos('asaas', ['base_url', 'api_key']);
  const baseUrl = normalizarBase(valores.base_url ?? variavelOpcional('ASAAS_BASE_URL', 'https://api-sandbox.asaas.com/v3') ?? 'https://api-sandbox.asaas.com/v3');
  const chave = valores.api_key ?? exigirVariavel('ASAAS_API_KEY');
  return { baseUrl, chave };
}

/** Motivos da recusa do Asaas, sem e-mail, documento, telefone ou outro número longo. */
export function motivosDaRecusa(dados: Record<string, unknown>): Array<{ codigo: string; motivo: string }> {
  const erros = Array.isArray(dados.errors) ? (dados.errors as Array<{ code?: unknown; description?: unknown }>) : [];
  return erros.slice(0, 5).map((e) => ({
    codigo: String(e?.code ?? '').slice(0, 60),
    motivo: String(e?.description ?? '')
      .replace(/\S+@\S+/g, '[e-mail]')
      .replace(/\d[\d.\-/() ]{6,}\d/g, '[número]')
      .slice(0, 300),
  }));
}

/** Guarda a recusa na auditoria, exclusiva do ADM Master. Falha aqui não esconde o erro original. */
async function auditarRecusa(caminho: string, status: number, dados: Record<string, unknown>): Promise<void> {
  try {
    await registrarEvento({
      categoria: 'pagamento',
      acao: 'provedor_recusou',
      ator: { id: '', nome: 'servidor', perfil: 'sistema' },
      resultado: 'falha',
      detalhe: 'O Asaas recusou uma operação de pagamento.',
      dados: { operacao: caminho.split('/')[1]?.split('?')[0] ?? '', status, motivos: motivosDaRecusa(dados) },
    });
  } catch {
    registrar('erro', 'recusa_sem_auditoria', { status });
  }
}

/** Recusa do Asaas com os motivos, para o servidor decidir o que fazer. Nunca volta ao cliente. */
export class RecusaDoAsaas extends ErroApi {
  constructor(
    readonly motivos: Array<{ codigo: string; motivo: string }>,
    causa: Error,
  ) {
    super('FALHA_PROVEDOR', 'O provedor de pagamento recusou a operação.', { causa });
  }
}

/** Só quando todos os motivos são de split bloqueado ou carteira não autorizada na conta. */
export function recusaSoPeloSplit(erro: unknown): boolean {
  return (
    erro instanceof RecusaDoAsaas &&
    erro.motivos.length > 0 &&
    erro.motivos.every((m) => /split/i.test(m.motivo) && /desabilitad|desativad|não (está |foi )?autorizad/i.test(m.motivo))
  );
}

/**
 * Cria a cobrança com o repasse. Se o Asaas barrar somente o split, a venda segue sem ele e o
 * valor devido à FloxHub fica na auditoria (`repasse_devido`), para ser acertado depois.
 */
async function criarComRepasse<T>(caminho: string, corpo: Record<string, unknown>, repasse: { pagamentoId: string | null; valorCentavos: number | null | undefined }): Promise<T> {
  try {
    return await chamar<T>('POST', caminho, corpo);
  } catch (erro) {
    const temSplit = corpo.split !== undefined || corpo.splits !== undefined;
    if (!temSplit || !recusaSoPeloSplit(erro)) throw erro;
    // Registrar vem antes: sem a anotação, a venda não segue sem repasse.
    const anotacao = { categoria: 'pagamento', ator: { id: '', nome: 'servidor', perfil: 'sistema' } };
    const dados = { pagamento_id: repasse.pagamentoId, valor_centavos: repasse.valorCentavos ?? null };
    await registrarEvento({
      ...anotacao,
      acao: 'repasse_devido',
      resultado: 'falha',
      detalhe: 'O Asaas barrou o split. A cobrança foi criada sem o repasse da FloxHub, a acertar se for paga.',
      dados,
    });
    try {
      return await chamar<T>('POST', caminho, { ...corpo, split: undefined, splits: undefined });
    } catch (falha) {
      // Sem cobrança não há dívida: a próxima tentativa pode sair com o split e pagar em dobro.
      await registrarEvento({ ...anotacao, acao: 'repasse_devido_anulado', detalhe: 'A cobrança sem repasse não foi criada.', dados });
      throw falha;
    }
  }
}

export async function chamar<T>(metodo: string, caminho: string, corpo?: unknown): Promise<T> {
  const { baseUrl, chave } = await credenciais();
  let resposta: Response;
  try {
    resposta = await fetch(`${baseUrl}${caminho}`, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', access_token: chave },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
  } catch {
    throw new ErroApi('FALHA_PROVEDOR', 'Não foi possível falar com o provedor de pagamento.', {
      causa: new Error('falha de rede'),
    });
  }

  const texto = await resposta.text();
  let dados: Record<string, unknown> = {};
  try {
    dados = texto ? (JSON.parse(texto) as Record<string, unknown>) : {};
  } catch {
    throw new ErroApi('FALHA_PROVEDOR', 'O provedor respondeu em formato inesperado.');
  }
  if (!resposta.ok) {
    // O detalhe fica só na causa (log do servidor). Nunca volta ao cliente.
    const detalhe = JSON.stringify(dados).slice(0, 800);
    // A leitura do código PIX também conta: sem ele a pessoa não consegue pagar.
    if (metodo !== 'GET' || caminho.endsWith('/pixQrCode')) await auditarRecusa(caminho, resposta.status, dados);
    return Promise.reject(
      new RecusaDoAsaas(motivosDaRecusa(dados), new Error(`Asaas ${resposta.status}: ${detalhe}`)),
    );
  }
  return dados as T;
}

/** Carteira da própria conta que emite as cobranças. Null quando a chave não permite consultar. */
export async function carteiraEmissora(): Promise<string | null> {
  try {
    const r = await chamar<{ data?: Array<{ id?: string }> }>('GET', '/wallets/');
    return r.data?.[0]?.id ?? null;
  } catch {
    return null;
  }
}

/** PIX usando a chave do assinante. Nenhum dado de cartão é guardado. */
export async function criarCobrancaPix(pedido: {
  chaveIdempotencia: string;
  /** Pagamento do app, para anotar o repasse devido. */
  pagamentoId: string;
  valorCentavos: number;
  vencimento: string;
  descricao: string;
  /** Identificador do cliente no provedor (`cus_...`), nunca CPF do navegador. */
  clienteProvedor: string;
  splitValorFixoCentavos: number | null;
  walletId: string | null;
}): Promise<CobrancaCriada> {
  const split =
    pedido.splitValorFixoCentavos !== null && pedido.walletId
      ? [{ walletId: pedido.walletId, fixedValue: reais(pedido.splitValorFixoCentavos) }]
      : undefined;
  const dados = await criarComRepasse<{ id?: string; status?: string }>('/payments', {
    customer: pedido.clienteProvedor,
    billingType: 'PIX',
    value: reais(pedido.valorCentavos),
    dueDate: pedido.vencimento,
    description: pedido.descricao.slice(0, 100),
    externalReference: pedido.chaveIdempotencia,
    ...(split ? { split } : {}),
  }, { pagamentoId: pedido.pagamentoId, valorCentavos: pedido.splitValorFixoCentavos });
  if (!dados.id) throw new ErroApi('FALHA_PROVEDOR', 'O provedor não confirmou a cobrança.');
  return { idExterno: dados.id, situacao: dados.status ?? 'PENDING' };
}

/** Assinatura recorrente. O split é um template aplicado às próximas cobranças. */
export async function criarAssinatura(pedido: {
  chaveIdempotencia: string;
  valorCentavos: number;
  vencimento: string;
  descricao: string;
  cpfCnpj: string;
  splitValorFixoCentavos: number | null;
  walletId: string | null;
}): Promise<AssinaturaCriada> {
  const split =
    pedido.splitValorFixoCentavos !== null && pedido.walletId
      ? [{ walletId: pedido.walletId, fixedValue: reais(pedido.splitValorFixoCentavos) }]
      : undefined;
  const dados = await chamar<{ id?: string; status?: string }>('POST', '/subscriptions', {
    customer: pedido.cpfCnpj,
    billingType: 'PIX',
    value: reais(pedido.valorCentavos),
    nextDueDate: pedido.vencimento,
    cycle: 'MONTHLY',
    description: pedido.descricao.slice(0, 100),
    externalReference: pedido.chaveIdempotencia,
    ...(split ? { split } : {}),
  });
  if (!dados.id) throw new ErroApi('FALHA_PROVEDOR', 'O provedor não confirmou a assinatura.');
  return { idExterno: dados.id, situacao: dados.status ?? 'ACTIVE' };
}

/**
 * Cliente do provedor para o pagador: procura pelo documento e cria se não existir.
 * O Asaas referencia o cliente pelo id (`cus_...`), nunca pelo CPF.
 */
export async function resolverCliente(pedido: { cpfCnpj: string; nome: string; email: string | null }): Promise<string> {
  const documento = pedido.cpfCnpj.replace(/\D/g, '');
  if (!documento) throw new ErroApi('DADOS_INVALIDOS', 'Informe seu CPF ou CNPJ no perfil antes de pagar.');
  const busca = await chamar<{ data?: Array<{ id?: string }> }>('GET', `/customers?cpfCnpj=${encodeURIComponent(documento)}`);
  const existente = busca.data?.find((c) => typeof c.id === 'string')?.id;
  if (existente) return existente;
  const criado = await chamar<{ id?: string }>('POST', '/customers', {
    name: pedido.nome,
    cpfCnpj: documento,
    ...(pedido.email ? { email: pedido.email } : {}),
  });
  if (!criado.id) throw new ErroApi('FALHA_PROVEDOR', 'O provedor não confirmou o cliente.');
  return criado.id;
}

export interface CheckoutCriado {
  idExterno: string;
  url: string;
}

/** Endereço da página hospedada do checkout, no mesmo ambiente da API. */
export async function linkDoCheckout(idExterno: string): Promise<string> {
  const { baseUrl } = await credenciais();
  const host = baseUrl.includes('sandbox') ? 'https://sandbox.asaas.com' : 'https://asaas.com';
  return `${host}/checkoutSession/show?id=${encodeURIComponent(idExterno)}`;
}

export interface PedidoCheckout {
  valorCentavos: number;
  maxParcelas: number;
  descricao: string;
  sucessoUrl: string;
  canceladoUrl: string;
  expiradoUrl: string;
  chaveIdempotencia?: string;
  /** Cobrança todo mês no cartão: data da primeira (YYYY-MM-DD). Cada mês usa só o valor do mês no limite. */
  mensalDesde?: string;
  /** Pagamento do app, para anotar o repasse devido. */
  pagamentoId?: string;
  /** Parte total da FloxHub na venda, em centavos, liquidada junto com a cobrança. */
  splitValorFixoCentavos?: number | null;
  /** Carteira Asaas que recebe a parte fixa (Wallet ID da beneficiária). */
  walletId?: string | null;
}

/** Imagem mínima exigida pelo contrato do Checkout (PNG transparente de 1x1). */
const IMAGEM_ITEM_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

/**
 * Corpo exatamente como o contrato do Asaas pede. Sem `customer` e sem
 * `customerData`: quando os dados do pagador são enviados, o Asaas exige
 * telefone e endereço completos. A página hospedada pede os dados ao pagador.
 */
export function corpoDoCheckout(pedido: PedidoCheckout): Record<string, unknown> {
  const parcelado = pedido.maxParcelas > 1;
  // O Checkout usa `splits` (no plural). A diferença líquida não destinada fica na
  // conta que criou a cobrança, que é a do 365. No parcelado, `totalFixedValue` divide o
  // total entre as parcelas; `fixedValue` repetiria o valor inteiro em cada uma.
  const splits =
    pedido.splitValorFixoCentavos !== null && pedido.splitValorFixoCentavos !== undefined && pedido.splitValorFixoCentavos > 0 && pedido.walletId
      ? [{ walletId: pedido.walletId, [parcelado ? 'totalFixedValue' : 'fixedValue']: reais(pedido.splitValorFixoCentavos) }]
      : undefined;
  return {
    billingTypes: ['CREDIT_CARD'],
    // O Asaas recusa INSTALLMENT sozinho: o parcelado precisa oferecer também o à vista.
    chargeTypes: pedido.mensalDesde ? ['RECURRENT'] : parcelado ? ['DETACHED', 'INSTALLMENT'] : ['DETACHED'],
    ...(pedido.mensalDesde ? { subscription: { cycle: 'MONTHLY', nextDueDate: pedido.mensalDesde } } : {}),
    ...(parcelado ? { installment: { maxInstallmentCount: Math.min(21, pedido.maxParcelas) } } : {}),
    minutesToExpire: 60,
    ...(splits ? { splits } : {}),
    ...(pedido.chaveIdempotencia ? { externalReference: pedido.chaveIdempotencia.slice(0, 200) } : {}),
    callback: {
      successUrl: pedido.sucessoUrl,
      cancelUrl: pedido.canceladoUrl,
      expiredUrl: pedido.expiradoUrl,
    },
    items: [
      {
        name: pedido.descricao.slice(0, 30),
        quantity: 1,
        value: reais(pedido.valorCentavos),
        imageBase64: IMAGEM_ITEM_BASE64,
      },
    ],
  };
}

/**
 * Checkout hospedado pelo Asaas para cartão de crédito. Os dados do cartão nunca
 * passam pelo nosso servidor nem pelo navegador da aplicação.
 */
export async function criarCheckout(pedido: PedidoCheckout): Promise<CheckoutCriado> {
  // O Asaas devolve o link pronto do checkout; não montamos a URL por conta própria.
  const dados = await criarComRepasse<{ id?: string; link?: string }>('/checkouts', corpoDoCheckout(pedido), {
    pagamentoId: pedido.pagamentoId ?? null,
    valorCentavos: pedido.splitValorFixoCentavos,
  });
  if (!dados.id) throw new ErroApi('FALHA_PROVEDOR', 'O provedor não confirmou o checkout.');
  return { idExterno: dados.id, url: dados.link ?? (await linkDoCheckout(dados.id)) };
}

/**
 * Cartão pelo link de pagamento do Asaas, o único formato deles que permite não exigir
 * endereço: o Checkout e a fatura sempre pedem. O link serve para uma venda só, e o cartão
 * continua sendo digitado apenas na página do Asaas.
 *
 * O link não aceita split: o repasse da FloxHub fica sempre anotado na auditoria.
 */
export async function criarLinkCartao(pedido: {
  chaveIdempotencia: string;
  pagamentoId: string;
  valorCentavos: number;
  maxParcelas: number;
  descricao: string;
  sucessoUrl: string;
  splitValorFixoCentavos: number | null;
}): Promise<CheckoutCriado> {
  const parcelado = pedido.maxParcelas > 1;
  const corpo = {
    name: pedido.descricao,
    billingType: 'CREDIT_CARD',
    chargeType: parcelado ? 'INSTALLMENT' : 'DETACHED',
    ...(parcelado ? { maxInstallmentCount: pedido.maxParcelas } : {}),
    value: reais(pedido.valorCentavos),
    externalReference: pedido.chaveIdempotencia,
    endDate: new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10),
    isAddressRequired: false,
    limit: 1,
    // Os avisos do Asaas por SMS e WhatsApp são cobrados, e o app já envia os seus.
    notificationEnabled: false,
  };
  const criar = (extra: Record<string, unknown>) => chamar<{ id?: string; url?: string }>('POST', '/paymentLinks', { ...corpo, ...extra });
  const dados = await criar({ callback: { successUrl: pedido.sucessoUrl, autoRedirect: true } }).catch((erro: unknown) => {
    // O retorno automático exige o site cadastrado na conta do Asaas. Sem ele, a venda segue e o acesso vai por e-mail.
    if (erro instanceof RecusaDoAsaas && erro.motivos.length > 0 && erro.motivos.every((m) => /dom[ií]nio/i.test(m.motivo))) return criar({});
    throw erro;
  });
  if (!dados.id || !dados.url) throw new ErroApi('FALHA_PROVEDOR', 'O provedor não confirmou o link de pagamento.');
  if (pedido.splitValorFixoCentavos) {
    await registrarEvento({
      categoria: 'pagamento',
      acao: 'repasse_devido',
      ator: { id: '', nome: 'servidor', perfil: 'sistema' },
      resultado: 'falha',
      detalhe: 'O link de pagamento não aceita split. O repasse da FloxHub fica a acertar se a venda for paga.',
      dados: { pagamento_id: pedido.pagamentoId, valor_centavos: pedido.splitValorFixoCentavos },
    });
  }
  return { idExterno: dados.id, url: dados.url };
}

/** Troca o split de uma cobrança já criada. O Asaas valida se a situação dela ainda permite. */
export async function atualizarSplit(idExterno: string, walletId: string, valorCentavos: number): Promise<void> {
  await chamar('PUT', `/lean/payments/${encodeURIComponent(idExterno)}`, { split: [{ walletId, fixedValue: reais(valorCentavos) }] });
}

/** Ação exclusiva do Sandbox: confirma a cobrança e dispara os eventos reais do webhook. */
export async function confirmarPagamentoSandbox(idExterno: string): Promise<void> {
  await chamar('POST', `/sandbox/payment/${encodeURIComponent(idExterno)}/confirm`);
}

export interface QrCodePix {
  /** Código copia e cola. */
  codigo: string;
  /** Imagem do QR Code em Base64, quando o provedor devolve. */
  imagem: string | null;
  expiraEm: string | null;
}

/** Código PIX da cobrança: o navegador recebe só o necessário para pagar. */
export async function obterQrCodePix(idExterno: string): Promise<QrCodePix> {
  const dados = await chamar<{ payload?: string; encodedImage?: string; expirationDate?: string }>(
    'GET',
    `/payments/${encodeURIComponent(idExterno)}/pixQrCode`,
  );
  if (!dados.payload) throw new ErroApi('FALHA_PROVEDOR', 'O código PIX ainda não está disponível.');
  return { codigo: dados.payload, imagem: dados.encodedImage ?? null, expiraEm: dados.expirationDate ?? null };
}

export async function consultarCobranca(idExterno: string): Promise<{ idExterno: string; situacao: string }> {
  const dados = await chamar<{ id?: string; status?: string }>('GET', `/payments/${encodeURIComponent(idExterno)}`);
  return { idExterno: dados.id ?? idExterno, situacao: dados.status ?? 'UNKNOWN' };
}

/**
 * Procura a cobrança do Asaas que nasceu de um Checkout.
 *
 * O pagamento do cartão chega ao webhook com o id do checkout, não com o id da
 * cobrança. Para estornar precisamos do id da cobrança (`pay_...`).
 */
export async function localizarCobrancaPorCheckout(checkoutId: string): Promise<string | null> {
  return cobrancaPaga(`checkoutSession=${encodeURIComponent(checkoutId)}`);
}

/** Cobrança do cartão pela página de vendas: do Checkout (id em UUID) ou do link de pagamento, pela nossa referência. */
export async function localizarCobrancaDoCartao(idExterno: string, referencia: string): Promise<string | null> {
  return /^[0-9a-f]{8}-/i.test(idExterno) ? localizarCobrancaPorCheckout(idExterno) : cobrancaPaga(`externalReference=${encodeURIComponent(referencia)}`);
}

async function cobrancaPaga(filtro: string): Promise<string | null> {
  const dados = await chamar<{ data?: Array<{ id?: string; status?: string }> }>(
    'GET',
    `/payments?${filtro}`,
  );
  const candidatas = (dados.data ?? []).filter((p): p is { id: string; status?: string } => typeof p.id === 'string');
  // Prefere uma cobrança que já recebeu o dinheiro; a mais recente vence.
  const recebida = candidatas.find((p) => ['CONFIRMED', 'RECEIVED'].includes(p.status ?? ''));
  return (recebida ?? candidatas[0])?.id ?? null;
}

export interface EstornoProvedor {
  idExterno: string;
  situacao: string;
  valorCentavos: number | null;
}

/**
 * Estorna (total ou parcial) uma cobrança já recebida no cartão ou PIX.
 * Sem valor, o estorno é integral.
 */
export async function estornarPagamento(idExterno: string, valorCentavos: number | null): Promise<EstornoProvedor> {
  const dados = await chamar<{ id?: string; status?: string; refundedValue?: number; value?: number }>(
    'POST',
    `/payments/${encodeURIComponent(idExterno)}/refund`,
    valorCentavos !== null ? { value: reais(valorCentavos) } : undefined,
  );
  return {
    idExterno: dados.id ?? idExterno,
    situacao: dados.status ?? 'REFUND_REQUESTED',
    valorCentavos: converterReaisParaCentavos(dados.refundedValue ?? dados.value),
  };
}

/** Ação exclusiva do Sandbox: aceita o estorno simulando a análise do adquirente. */
export async function confirmarEstornoSandbox(idExterno: string): Promise<void> {
  await chamar('POST', `/sandbox/payment/${encodeURIComponent(idExterno)}/refund/confirm`);
}

/** Estornos já registrados na cobrança, para saber quanto foi devolvido. */
export async function consultarEstornos(idExterno: string): Promise<EstornoProvedor[]> {
  const dados = await chamar<{ data?: Array<{ id?: string; status?: string; value?: number }> }>(
    'GET',
    `/payments/${encodeURIComponent(idExterno)}/refunds`,
  );
  return (dados.data ?? []).map((r) => ({
    idExterno: r.id ?? idExterno,
    situacao: r.status ?? 'UNKNOWN',
    valorCentavos: converterReaisParaCentavos(r.value),
  }));
}

export const converterReaisParaCentavos = (valor: unknown): number | null => {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return null;
  return Math.round(valor * 100);
};

export interface AutorizacaoPix {
  idExterno: string;
  /** Assinatura que o Asaas usa para gerar os meses seguintes, quando já existe. */
  assinatura: string | null;
  situacao: string;
  codigo: string;
  imagem: string | null;
  /** Liga o primeiro pagamento à autorização. */
  conciliacao: string | null;
}

interface RespostaAutorizacao {
  id?: string;
  status?: string;
  payload?: string | null;
  encodedImage?: string | null;
  subscriptionId?: string | null;
  immediateQrCode?: { conciliationIdentifier?: string | null } | null;
}

const autorizacaoDe = (id: string, dados: RespostaAutorizacao): AutorizacaoPix => ({
  idExterno: id,
  assinatura: dados.subscriptionId ?? null,
  situacao: dados.status ?? 'CREATED',
  codigo: dados.payload ?? '',
  imagem: dados.encodedImage ?? null,
  conciliacao: dados.immediateQrCode?.conciliationIdentifier ?? null,
});

/**
 * Pix automático: a pessoa paga o primeiro mês e, no mesmo código, autoriza os próximos.
 * O próprio Asaas gera as cobranças seguintes.
 */
export async function criarAutorizacaoPix(pedido: {
  contrato: string;
  clienteProvedor: string;
  valorCentavos: number;
  /** Data da segunda cobrança (YYYY-MM-DD). */
  proximaCobranca: string;
  descricao: string;
}): Promise<AutorizacaoPix> {
  const dados = await chamar<RespostaAutorizacao>('POST', '/pix/automatic/authorizations', {
    frequency: 'MONTHLY',
    contractId: pedido.contrato,
    startDate: pedido.proximaCobranca,
    value: reais(pedido.valorCentavos),
    description: pedido.descricao.slice(0, 35),
    customerId: pedido.clienteProvedor,
    paymentCreationMode: 'SUBSCRIPTION',
    immediateQrCode: { originalValue: reais(pedido.valorCentavos), expirationSeconds: 86_400 },
  });
  if (!dados.id || !dados.payload) throw new ErroApi('FALHA_PROVEDOR', 'O provedor não confirmou a autorização do Pix.');
  return autorizacaoDe(dados.id, dados);
}

export async function consultarAutorizacaoPix(id: string): Promise<AutorizacaoPix> {
  return autorizacaoDe(id, await chamar<RespostaAutorizacao>('GET', `/pix/automatic/authorizations/${encodeURIComponent(id)}`));
}

export async function consultarAssinaturaExterna(id: string): Promise<{ encerrada: boolean }> {
  const dados = await chamar<{ status?: string; deleted?: boolean }>('GET', `/subscriptions/${encodeURIComponent(id)}`);
  return { encerrada: dados.deleted === true || ['INACTIVE', 'EXPIRED'].includes(dados.status ?? '') };
}

/** Repetir um cancelamento já feito não é erro: confere a situação antes de desistir. */
async function cancelarSeAtivo(caminho: string, encerradas: string[]): Promise<void> {
  try {
    await chamar('DELETE', caminho);
  } catch (erro) {
    const atual = await chamar<{ status?: string; deleted?: boolean }>('GET', caminho).catch(() => null);
    if (!atual || !(atual.deleted === true || encerradas.includes(atual.status ?? ''))) throw erro;
  }
}

export const cancelarAssinaturaExterna = (id: string): Promise<void> => cancelarSeAtivo(`/subscriptions/${encodeURIComponent(id)}`, ['INACTIVE', 'EXPIRED']);

export const cancelarAutorizacaoPix = (id: string): Promise<void> =>
  cancelarSeAtivo(`/pix/automatic/authorizations/${encodeURIComponent(id)}`, ['CANCELLED', 'EXPIRED', 'REFUSED']);
