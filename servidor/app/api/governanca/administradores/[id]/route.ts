import { exigirMaster } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { respostaDeErro } from '@/lib/erros';
import { atualizar } from '@/lib/governancaAdmin';
import { lerCorpo } from '@/lib/requisicao';

export async function PATCH(
  requisicao: Request,
  contexto: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    await exigirMaster(requisicao);
    const { id } = await contexto.params;
    const corpo = await lerCorpo(requisicao);
    const dados: Record<string, unknown> = {};
    for (const chave of ['nome', 'email', 'telefone', 'departamento', 'situacao'] as const) {
      if (typeof corpo[chave] === 'string') dados[chave] = corpo[chave];
    }
    if (Array.isArray(corpo.funcaoIds)) dados.funcaoIds = (corpo.funcaoIds as unknown[]).map(String);
    return comCors(Response.json({ administrador: await atualizar(id, dados as never) }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
