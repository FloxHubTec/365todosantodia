import { revalidateTag } from 'next/cache';
import { exigirMaster } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { ACOES_CONTA, mudarConta, type AcaoConta } from '@/lib/gestaoContas';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';

/** Suspender, liberar ou excluir uma conta. Exclusivo do ADM Master. */
export async function POST(requisicao: Request, contexto: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const operador = await exigirMaster(requisicao);
    const { id } = await contexto.params;
    const corpo = await lerCorpo(requisicao);
    const acao = String(corpo.acao ?? '') as AcaoConta;
    if (!ACOES_CONTA.includes(acao)) throw new ErroApi('DADOS_INVALIDOS', 'Ação desconhecida.');
    const motivo = textoObrigatorio(corpo, 'motivo', { minimo: 10, maximo: 500 });
    await mudarConta(operador, id, acao, motivo, typeof corpo.confirmacao === 'string' ? corpo.confirmacao : '');
    revalidateTag('financeiro', 'max');
    return comCors(Response.json({ ok: true }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
