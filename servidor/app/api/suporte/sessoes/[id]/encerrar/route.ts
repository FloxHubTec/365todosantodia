import { comCors, respostaPreflight } from '@/lib/cors';
import { exigirMaster } from '@/lib/conta';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { encerrarSessao } from '@/lib/suporte';

export function OPTIONS(): Response {
  return respostaPreflight();
}

/** Encerra a sessão de suporte, com registro na auditoria. */
export async function POST(
  requisicao: Request,
  contexto: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const conta = await exigirMaster(requisicao);
    const { id } = await contexto.params;
    const sessao = await encerrarSessao(conta, id);
    if (!sessao) throw new ErroApi('NAO_ENCONTRADO', 'Sessão de suporte não encontrada.');
    return comCors(Response.json({ sessao }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
