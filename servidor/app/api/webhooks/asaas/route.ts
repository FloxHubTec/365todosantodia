import { persistirEvento, validarPayload, validarToken } from '@/lib/webhooks';
import { respostaDeErro } from '@/lib/erros';

/**
 * Webhook do Asaas: valida o token, persiste pelo id e responde 200 antes de
 * qualquer processamento demorado, como recomenda a documentação oficial.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    await validarToken(requisicao.headers.get('asaas-access-token'));
    const dados = validarPayload(await requisicao.json());
    await persistirEvento(dados);
    return Response.json({ received: true });
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
