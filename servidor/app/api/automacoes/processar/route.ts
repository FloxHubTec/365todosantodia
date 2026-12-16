import { comCors, respostaPreflight } from '@/lib/cors';
import { processarFila } from '@/lib/automacoes';
import { ErroApi, respostaDeErro } from '@/lib/erros';

export function OPTIONS(): Response {
  return respostaPreflight();
}

/** Processa os canais do aplicativo e do WhatsApp. E-mail segue sem processamento. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const segredo = process.env.SERVICO_AGENDADOR_TOKEN;
    if (!segredo || requisicao.headers.get('x-servico-token') !== segredo) {
      throw new ErroApi('NAO_AUTENTICADO', 'Solicitação não autorizada.');
    }
    return comCors(Response.json(await processarFila()));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
