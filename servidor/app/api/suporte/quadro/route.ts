import { comCors, respostaPreflight } from '@/lib/cors';
import { exigirMaster } from '@/lib/conta';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';
import { abrirQuadro } from '@/lib/suporte';

export function OPTIONS(): Response {
  return respostaPreflight();
}

/**
 * Prepara o quadro de suporte: confere dono e prazo da sessão, registra o
 * acesso e devolve a identidade somente leitura da conta atendida.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirMaster(requisicao);
    const corpo = await lerCorpo(requisicao);
    const id = textoObrigatorio(corpo, 'sessaoSuporteId', { minimo: 36, maximo: 36 });
    const quadro = await abrirQuadro(conta, id);
    if (!quadro) throw new ErroApi('NAO_ENCONTRADO', 'Sessão de suporte inválida ou encerrada.');
    return comCors(Response.json(quadro));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
