import { exigirMaster } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { respostaDeErro } from '@/lib/erros';
import { atualizar } from '@/lib/governancaAdmin';
import { lerCorpo } from '@/lib/requisicao';

/** O aplicativo envia toda gravação como POST (o CORS não libera outros métodos). */
export async function POST(
  requisicao: Request,
  contexto: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const operador = await exigirMaster(requisicao);
    const { id } = await contexto.params;
    const corpo = await lerCorpo(requisicao);
    const dados: Record<string, unknown> = {};
    for (const chave of ['nome', 'email', 'telefone', 'departamento', 'situacao'] as const) {
      if (typeof corpo[chave] === 'string') dados[chave] = corpo[chave];
    }
    if (Array.isArray(corpo.funcaoIds)) dados.funcaoIds = (corpo.funcaoIds as unknown[]).map(String);
    if (Array.isArray(corpo.permissoesIndividuais)) dados.permissoesIndividuais = corpo.permissoesIndividuais;
    return comCors(Response.json({ administrador: await atualizar(operador, id, dados as never) }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
