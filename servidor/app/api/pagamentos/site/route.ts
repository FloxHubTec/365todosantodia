import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { criarPedido, limitarConsultas, origemDaRequisicao, validarPedido } from '@/lib/pedidoSite';
import { lerCorpo } from '@/lib/requisicao';

/**
 * Compra direta na página de vendas, sem conta. Nenhum dado de cartão passa por
 * aqui e nada é liberado nesta etapa: o acesso só nasce com a confirmação do Asaas.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    limitarConsultas(requisicao, 'pedido-site', 15);
    const corpo = await lerCorpo(requisicao);
    // Campo escondido na página: só programas automáticos preenchem.
    if (corpo.site) throw new ErroApi('DADOS_INVALIDOS', 'Não foi possível concluir o pedido.');
    const resposta = await criarPedido(validarPedido(corpo), origemDaRequisicao(requisicao));
    return comCors(Response.json(resposta, { status: 201 }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
