import { comCors, respostaPreflight } from '@/lib/cors';
import { exigirConta } from '@/lib/conta';
import { respostaDeErro } from '@/lib/erros';
import { lerCorpo } from '@/lib/requisicao';
import { receberOperacoes, type OperacaoSincronizacao } from '@/lib/sincronizacao';

export function OPTIONS(): Response {
  return respostaPreflight();
}

/** Recebe um lote da fila local de uma conta autenticada. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirConta(requisicao);
    const corpo = await lerCorpo(requisicao);
    const operacoes = Array.isArray(corpo.operacoes) ? (corpo.operacoes as OperacaoSincronizacao[]) : [];
    return comCors(Response.json(await receberOperacoes(conta, operacoes)));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
