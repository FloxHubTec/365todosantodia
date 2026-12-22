import { comCors, respostaPreflight } from '@/lib/cors';
import { respostaDeErro } from '@/lib/erros';
import { limitarConsultas, situacaoDoPedido } from '@/lib/pedidoSite';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';

/** Diz se o pedido já foi pago. Não devolve nome, e-mail nem link de acesso. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    limitarConsultas(requisicao, 'situacao-site', 120);
    const corpo = await lerCorpo(requisicao);
    return comCors(Response.json(await situacaoDoPedido(textoObrigatorio(corpo, 'pedido', { maximo: 36 }))));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
