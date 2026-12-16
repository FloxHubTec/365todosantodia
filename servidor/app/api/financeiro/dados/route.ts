import { exigirMaster } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { lerDadosFinanceiros } from '@/lib/dadosFinanceiros';
import { respostaDeErro } from '@/lib/erros';

/** Dados financeiros protegidos, lidos pelo servidor com service_role. */
export async function GET(requisicao: Request): Promise<Response> {
  try {
    await exigirMaster(requisicao);
    return comCors(Response.json(await lerDadosFinanceiros()));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
