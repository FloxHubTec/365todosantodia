import { exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';
import { abrirChamado, atualizarChamado } from '@/lib/suporteChamados';

export function OPTIONS(): Response {
  return respostaPreflight();
}

function registro(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

/**
 * Escrita de chamados de suporte. A identidade e a permissão são conferidas no
 * servidor; o assinante só atende o próprio pedido e a equipe depende de
 * `suporte` (PD-090). O navegador nunca grava a linha final.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirConta(requisicao);
    const corpo = await lerCorpo(requisicao);
    const operacao = textoObrigatorio(corpo, 'operacao', { minimo: 5, maximo: 20 });
    if (operacao === 'abrir') {
      const chamado = await abrirChamado(conta, registro(corpo.chamado));
      return comCors(Response.json({ chamado }));
    }
    if (operacao === 'atualizar') {
      const id = textoObrigatorio(corpo, 'id', { minimo: 1, maximo: 100 });
      const chamado = await atualizarChamado(conta, id, registro(corpo.mudanca));
      return comCors(Response.json({ chamado }));
    }
    throw new ErroApi('DADOS_INVALIDOS', 'Operação desconhecida.');
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
