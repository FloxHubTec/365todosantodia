import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo } from '@/lib/requisicao';
import { enfileirar, type ItemFila } from '@/lib/automacoes';

export function OPTIONS(): Response {
  return respostaPreflight();
}

/** Recebe itens da fila de automações, com idempotência por pessoa e chave. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const segredo = process.env.SERVICO_AGENDADOR_TOKEN;
    if (!segredo || requisicao.headers.get('x-servico-token') !== segredo) {
      throw new ErroApi('NAO_AUTENTICADO', 'Solicitação não autorizada.');
    }
    const corpo = await lerCorpo(requisicao);
    const itens = Array.isArray(corpo.itens) ? (corpo.itens as ItemFila[]) : [];
    return comCors(Response.json(await enfileirar(itens, 'agendador')));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
