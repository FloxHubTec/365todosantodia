import { conciliar } from '@/lib/conciliacao';
import { ErroApi, respostaDeErro } from '@/lib/erros';

/** Conciliação das parcelas registradas pelo provedor. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const segredo = process.env.SERVICO_AGENDADOR_TOKEN;
    if (!segredo || requisicao.headers.get('x-servico-token') !== segredo) {
      throw new ErroApi('NAO_AUTENTICADO', 'Solicitação não autorizada.');
    }
    return Response.json(await conciliar());
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
