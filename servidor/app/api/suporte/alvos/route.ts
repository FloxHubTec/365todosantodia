import { comCors, respostaPreflight } from '@/lib/cors';
import { exigirMaster } from '@/lib/conta';
import { respostaDeErro } from '@/lib/erros';
import { listarAlvos } from '@/lib/suporte';

export function OPTIONS(): Response {
  return respostaPreflight();
}

/** Contas que podem ser atendidas numa sessão de suporte. Nunca um Master. */
export async function GET(requisicao: Request): Promise<Response> {
  try {
    await exigirMaster(requisicao);
    return comCors(Response.json(await listarAlvos()));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
