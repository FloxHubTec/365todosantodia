import { comCors, respostaPreflight } from '@/lib/cors';
import { processarFila } from '@/lib/automacoes';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { finalDaCarteiraEmissora } from '@/lib/repasse';

export function OPTIONS(): Response {
  return respostaPreflight();
}

/** Processa os canais do aplicativo, do WhatsApp e do e-mail. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const segredo = process.env.SERVICO_AGENDADOR_TOKEN;
    if (!segredo || requisicao.headers.get('x-servico-token') !== segredo) {
      throw new ErroApi('NAO_AUTENTICADO', 'Solicitação não autorizada.');
    }
    const [fila, contaDasCobrancas] = await Promise.all([processarFila(), finalDaCarteiraEmissora()]);
    return comCors(Response.json({ ...fila, contaDasCobrancas }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
