import { respostaDeErro } from '@/lib/erros';
import { conferirAssinatura, conferirVerificacao, persistirEventos } from '@/lib/whatsappWebhooks';

/**
 * Webhook do WhatsApp (Meta): a verificação devolve o desafio e o aviso é
 * conferido pela assinatura do aplicativo antes de guardar qualquer metadado.
 * O conteúdo do corpo nunca é lido além do necessário para identificar o evento.
 */
export async function GET(requisicao: Request): Promise<Response> {
  const url = new URL(requisicao.url);
  try {
    await conferirVerificacao(url.searchParams.get('hub.mode'), url.searchParams.get('hub.verify_token'));
    return new Response(url.searchParams.get('hub.challenge') ?? '', { status: 200 });
  } catch {
    // A Meta espera uma recusa simples, sem detalhe.
    return new Response('Forbidden', { status: 403 });
  }
}

export async function POST(requisicao: Request): Promise<Response> {
  try {
    const corpo = await requisicao.text();
    await conferirAssinatura(corpo, requisicao.headers.get('x-hub-signature-256'));
    const resultado = await persistirEventos(JSON.parse(corpo) as unknown);
    return Response.json({ received: true, ...resultado });
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
