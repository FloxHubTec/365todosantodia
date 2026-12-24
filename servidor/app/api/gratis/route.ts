import { exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { respostaDeErro } from '@/lib/erros';
import { confirmarGrupo, iniciarPeriodoGratis } from '@/lib/periodoGratis';

export function OPTIONS(): Response {
  return respostaPreflight();
}

/** Começa os 3 dias grátis da própria conta ou, com `grupo: true`, registra que ela entrou no grupo. A identidade é a da sessão. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirConta(requisicao);
    const corpo = (await requisicao.json().catch(() => null)) as { grupo?: unknown } | null;
    return comCors(Response.json(corpo?.grupo === true ? await confirmarGrupo(conta) : await iniciarPeriodoGratis(conta)));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
