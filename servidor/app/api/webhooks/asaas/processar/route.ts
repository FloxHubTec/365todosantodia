import { processarEventos } from '@/lib/webhooks';
import { ErroApi, respostaDeErro } from '@/lib/erros';

/** Chamado pelo agendador para processar os eventos pendentes em segundo plano. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const segredo = process.env.SERVICO_AGENDADOR_TOKEN;
    if (!segredo || requisicao.headers.get('x-servico-token') !== segredo) {
      throw new ErroApi('NAO_AUTENTICADO', 'Solicitação não autorizada.');
    }
    return Response.json(await processarEventos());
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
