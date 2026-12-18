import { revalidateTag } from 'next/cache';
import { exigirMaster } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { escreverDadosFinanceiros } from '@/lib/dadosFinanceiros';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo } from '@/lib/requisicao';

/** Escrita financeira feita no servidor. Nenhuma chave privilegiada chega ao navegador. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    await exigirMaster(requisicao);
    const corpo = await lerCorpo(requisicao);
    const recurso = String(corpo.recurso ?? '');
    const recursos = ['regra', 'beneficiario', 'saque', 'gateway', 'historico_split', 'ajuste', 'analise', 'cupom', 'historico', 'cobranca'];
    if (!recursos.includes(recurso)) throw new ErroApi('DADOS_INVALIDOS', 'Recurso financeiro desconhecido.');
    if (!corpo.dados || typeof corpo.dados !== 'object' || Array.isArray(corpo.dados)) {
      throw new ErroApi('DADOS_INVALIDOS', 'Informe os dados da operação.');
    }
    await escreverDadosFinanceiros({ recurso: recurso as never, dados: corpo.dados as Record<string, unknown> });
    // A leitura em cache de /api/financeiro/dados fica antiga a partir daqui.
    revalidateTag('financeiro', 'max');
    return comCors(new Response(JSON.stringify({ ok: true }), { status: 201, headers: { 'Content-Type': 'application/json' } }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
