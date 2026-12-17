/**
 * Cliente do Asaas no servidor.
 *
 * A URL e a chave vêm do cofre de credenciais do servidor ou da variável de
 * ambiente equivalente. Sandbox por padrão.
 * Todo valor interno é centavos; a conversão para reais acontece aqui, uma vez.
 */
import { exigirVariavel, variavelOpcional } from './ambiente';
import { valoresEfetivos } from './cofre';
import { ErroApi } from './erros';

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

/** Credencial em vigor: cofre do administrador primeiro, ambiente depois. */
async function credenciais(): Promise<{ baseUrl: string; chave: string }> {
  const valores = await valoresEfetivos('asaas', ['base_url', 'api_key']);
  const baseUrl = (valores.base_url ?? variavelOpcional('ASAAS_BASE_URL', 'https://api-sandbox.asaas.com/v3') ?? 'https://api-sandbox.asaas.com/v3').replace(/\/+$/, '');
  const chave = valores.api_key ?? exigirVariavel('ASAAS_API_KEY');
  return { baseUrl, chave };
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
    // Nunca devolve a mensagem do provedor nem dados de cartão ao cliente.
    return Promise.reject(new ErroApi('FALHA_PROVEDOR', 'A cobrança não pôde ser criada.', { causa: new Error('provedor recusou') }));
  }
  return dados as T;
}

/** PIX usando a chave do assinante. Nenhum dado de cartão é guardado. */
export async function criarCobrancaPix(pedido: {
  chaveIdempotencia: string;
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
  const dados = await chamar<{ id?: string; status?: string }>('POST', '/payments', {
    customer: pedido.clienteProvedor,
    billingType: 'PIX',
    value: reais(pedido.valorCentavos),
    dueDate: pedido.vencimento,
    description: pedido.descricao.slice(0, 100),
    externalReference: pedido.chaveIdempotencia,
    ...(split ? { split } : {}),
  });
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

/**
 * Checkout hospedado pelo Asaas para cartão de crédito. Os dados do cartão nunca
 * passam pelo nosso servidor nem pelo navegador da aplicação.
 */
export async function criarCheckout(pedido: {
  valorCentavos: number;
  maxParcelas: number;
  descricao: string;
  sucessoUrl: string;
  canceladoUrl: string;
  expiradoUrl: string;
}): Promise<CheckoutCriado> {
  const parcelado = pedido.maxParcelas > 1;
  const dados = await chamar<{ id?: string }>('POST', '/checkouts', {
    billingTypes: ['CREDIT_CARD'],
    chargeTypes: parcelado ? ['DETACHED', 'INSTALLMENT'] : ['DETACHED'],
    ...(parcelado ? { installment: { maxInstallmentCount: Math.min(21, pedido.maxParcelas) } } : {}),
    minutesToExpire: 60,
    callback: {
      successUrl: pedido.sucessoUrl,
      cancelUrl: pedido.canceladoUrl,
      expiredUrl: pedido.expiradoUrl,
    },
    items: [{ name: pedido.descricao.slice(0, 100), quantity: 1, value: reais(pedido.valorCentavos) }],
  });
  if (!dados.id) throw new ErroApi('FALHA_PROVEDOR', 'O provedor não confirmou o checkout.');
  return { idExterno: dados.id, url: await linkDoCheckout(dados.id) };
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

export const converterReaisParaCentavos = (valor: unknown): number | null => {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return null;
  return Math.round(valor * 100);
};
