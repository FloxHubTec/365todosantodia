import { comCors, respostaPreflight } from '@/lib/cors';
import { respostaDeErro } from '@/lib/erros';
import { limitarConsultas, ofertaDoSite, validarCupom, validarPlano } from '@/lib/pedidoSite';
import { lerCorpo } from '@/lib/requisicao';

/** Valor de cada forma de pagamento do plano, já com cupom e ofertas do dia. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    limitarConsultas(requisicao, 'oferta-site', 60);
    const corpo = await lerCorpo(requisicao);
    return comCors(Response.json(await ofertaDoSite(validarPlano(corpo.plano), validarCupom(corpo.cupom))));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
