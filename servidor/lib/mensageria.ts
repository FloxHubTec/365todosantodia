/**
 * Canais de mensageria.
 *
 * E-mail usa a API do Resend diretamente, sem biblioteca nova, e só envia quando
 * RESEND_API_KEY e EMAIL_FROM estão configurados. WhatsApp permanece desligado:
 * o provedor ainda não foi escolhido (PD-070, PD-148). Nenhum dado íntimo entra
 * na mensagem ou no log.
 */
import { ErroApi } from './erros';

export const ASSUNTO_PADRAO = 'Uma novidade do 365 Todo Santo Dia';

export function emailHabilitado(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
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
  chaveIdempotencia: string;
}

/** Retorna o id externo quando envia, ou null quando o canal está desligado. */
export async function enviarEmail(pedido: PedidoEmail): Promise<string | null> {
  const chave = process.env.RESEND_API_KEY;
  const de = process.env.EMAIL_FROM;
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
      subject: ASSUNTO_PADRAO.slice(0, 90),
      text: pedido.texto.slice(0, 4000),
      html: `<p>${escaparHtml(pedido.texto.slice(0, 4000))}</p>`,
    }),
  });

  const corpo = (await resposta.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!resposta.ok || !corpo.id) {
    // A mensagem do provedor não volta para o cliente nem para os logs.
    throw new ErroApi('FALHA_PROVEDOR', 'O e-mail não pôde ser enviado.', { causa: new Error('provedor recusou') });
  }
  return corpo.id;
}

export function whatsappHabilitado(): boolean {
  return false;
}
