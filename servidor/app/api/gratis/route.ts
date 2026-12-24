import { exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { respostaDeErro } from '@/lib/erros';
import { iniciarPeriodoGratis } from '@/lib/periodoGratis';

export function OPTIONS(): Response {
  return respostaPreflight();
}

/** Começa os 3 dias grátis da própria conta. Nada vem do corpo: a identidade é a da sessão. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    return comCors(Response.json(await iniciarPeriodoGratis(await exigirConta(requisicao))));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
