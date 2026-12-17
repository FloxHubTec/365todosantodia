import { after } from 'next/server';
import { persistirEvento, processarEventos, validarPayload, validarToken } from '@/lib/webhooks';
import { respostaDeErro } from '@/lib/erros';

/**
 * Webhook do Asaas: valida o token, persiste pelo id e responde 200 antes de
 * qualquer processamento demorado, como recomenda a documentação oficial.
 * O processamento roda logo depois da resposta, sem esperar o cron diário.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    await validarToken(requisicao.headers.get('asaas-access-token'));
    const dados = validarPayload(await requisicao.json());
    const { duplicado } = await persistirEvento(dados);
    if (!duplicado) after(() => processarEventos(10).catch(() => undefined));
    return Response.json({ received: true });
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
