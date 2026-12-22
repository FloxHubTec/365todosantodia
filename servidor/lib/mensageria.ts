/**
 * Canais de mensageria.
 *
 * E-mail usa a API do Resend diretamente, sem biblioteca nova, e só envia quando
 * a chave e o remetente estão no cofre ou em RESEND_API_KEY e EMAIL_FROM.
 * WhatsApp usa a Cloud API da Meta e só envia quando o token e o identificador
 * do número estão no cofre, e apenas modelos aprovados. Nenhum dado íntimo entra
 * na mensagem ou no log.
 */
import { valoresEfetivos } from './cofre';
import { ErroApi } from './erros';

export const ASSUNTO_PADRAO = 'Uma novidade do 365 Todo Santo Dia';

export async function emailHabilitado(): Promise<boolean> {
  const valores = await valoresEfetivos('email', ['api_key', 'remetente']);
  return Boolean(valores.api_key && valores.remetente);
}

export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface PedidoEmail {
  para: string;
  assunto: string;
  texto: string;
  /** Versão formatada, montada só com textos nossos já escapados. Sem ela, vai o texto simples. */
  html?: string;
  chaveIdempotencia: string;
}

/** Retorna o id externo quando envia, ou null quando o canal está desligado. */
export async function enviarEmail(pedido: PedidoEmail): Promise<string | null> {
  const valores = await valoresEfetivos('email', ['api_key', 'remetente']);
  const chave = valores.api_key;
  const de = valores.remetente;
  if (!chave || !de) return null;

  const resposta = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${chave}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': pedido.chaveIdempotencia,
    },
    body: JSON.stringify({
      from: de,
      to: [pedido.para],
      subject: (pedido.assunto || ASSUNTO_PADRAO).slice(0, 90),
      text: pedido.texto.slice(0, 4000),
      html: pedido.html ?? `<p>${escaparHtml(pedido.texto.slice(0, 4000)).replace(/\n/g, '<br />')}</p>`,
    }),
  });

  const corpo = (await resposta.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!resposta.ok || !corpo.id) {
    // A mensagem do provedor não volta para o cliente nem para os logs.
    throw new ErroApi('FALHA_PROVEDOR', 'O e-mail não pôde ser enviado.', { causa: new Error('provedor recusou') });
  }
  return corpo.id;
}

export async function whatsappHabilitado(): Promise<boolean> {
  const valores = await valoresEfetivos('whatsapp', ['access_token', 'phone_number_id']);
  return Boolean(valores.access_token && valores.phone_number_id);
}

export interface PedidoWhatsapp {
  /** Destino com código do país, só dígitos. */
  para: string;
  /** Nome do modelo aprovado na Meta. */
  modelo: string;
  idioma: string;
  formato: 'posicional' | 'nomeado';
  parametros: Array<{ nome: string; texto: string }>;
  chaveIdempotencia: string;
}

/** Retorna o id da mensagem quando envia, ou null quando o canal está desligado. */
export async function enviarWhatsapp(pedido: PedidoWhatsapp): Promise<string | null> {
  const valores = await valoresEfetivos('whatsapp', ['access_token', 'phone_number_id', 'api_version']);
  if (!valores.access_token || !valores.phone_number_id) return null;

  const versao = valores.api_version ?? 'v21.0';
  const parametros = pedido.parametros.slice(0, 10).map((p) =>
    pedido.formato === 'nomeado'
      ? { type: 'text', parameter_name: p.nome, text: p.texto.slice(0, 1024) }
      : { type: 'text', text: p.texto.slice(0, 1024) },
  );

  const resposta = await fetch(`https://graph.facebook.com/${encodeURIComponent(versao)}/${encodeURIComponent(valores.phone_number_id)}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${valores.access_token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: pedido.para,
      type: 'template',
      template: {
        name: pedido.modelo,
        language: { code: pedido.idioma },
        ...(parametros.length ? { components: [{ type: 'body', parameters: parametros }] } : {}),
      },
      biz_opaque_callback_data: pedido.chaveIdempotencia.slice(0, 256),
    }),
  });

  const corpo = (await resposta.json().catch(() => ({}))) as { messages?: Array<{ id?: string }> };
  const id = corpo.messages?.[0]?.id;
  if (!resposta.ok || !id) {
    // A mensagem do provedor não volta para o cliente nem para os logs.
    throw new ErroApi('FALHA_PROVEDOR', 'A mensagem pelo WhatsApp não pôde ser enviada.', { causa: new Error('provedor recusou') });
  }
  return id;
}
