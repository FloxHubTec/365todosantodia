import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo } from '@/lib/requisicao';
import { registrarDistribuicoes, registrarExecucao, type ItemDistribuicao } from '@/lib/distribuicao';

export function OPTIONS(): Response {
  return respostaPreflight();
}

/** Chamado pelo agendador: fecha a rodada e grava as decisões com idempotência. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const segredo = process.env.SERVICO_AGENDADOR_TOKEN;
    if (!segredo || requisicao.headers.get('x-servico-token') !== segredo) {
      throw new ErroApi('NAO_AUTENTICADO', 'Solicitação não autorizada.');
    }
    const corpo = await lerCorpo(requisicao);
    const itens = Array.isArray(corpo.itens) ? (corpo.itens as ItemDistribuicao[]) : [];
    const resultado = await registrarDistribuicoes(itens, 'agendador');

    if (corpo.execucao && typeof corpo.execucao === 'object') {
      const e = corpo.execucao as Record<string, unknown>;
      await registrarExecucao({
        id: String(e.id ?? ''),
        data: String(e.data ?? ''),
        espaco: String(e.espaco ?? ''),
        por: String(e.por ?? 'agendador'),
        configuracaoVersao: Number(e.configuracaoVersao ?? 1),
        elegiveis: Number(e.elegiveis ?? 0),
        criadas: resultado.criadas,
        semConteudo: Number(e.semConteudo ?? 0),
        duplicidadesImpedidas: resultado.duplicidades,
      });
    }
    return comCors(Response.json(resultado));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
