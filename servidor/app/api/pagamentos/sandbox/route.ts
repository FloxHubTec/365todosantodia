import { ambienteAsaas, confirmarPagamentoSandbox } from '@/lib/asaas';
import { clienteServidor } from '@/lib/clienteServidor';
import { assinanteDaConta, exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';

/**
 * Simulação de pagamento, exclusiva do Sandbox do Asaas.
 *
 * Chama a ação de Sandbox que confirma a cobrança. O Asaas dispara então os
 * eventos reais do webhook, como em produção. Fora do Sandbox a rota recusa.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirConta(requisicao);
    const assinante = await assinanteDaConta(conta);
    if (!assinante) throw new ErroApi('SEM_PERMISSAO', 'Sua conta não tem permissão para esta ação.');

    const corpo = await lerCorpo(requisicao);
    const pagamentoId = textoObrigatorio(corpo, 'pagamentoId', { minimo: 36, maximo: 36 });
    const { data: pagamento, error } = await clienteServidor()
      .from('pagamentos')
      .select('id, id_externo, situacao')
      .eq('id', pagamentoId)
      .eq('assinante_id', assinante.id)
      .maybeSingle();
    if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar o pagamento.', { causa: error });
    if (!pagamento) throw new ErroApi('NAO_ENCONTRADO', 'Pagamento não encontrado.');
    const idExterno = pagamento.id_externo as string | null;
    if (!idExterno) throw new ErroApi('NAO_ENCONTRADO', 'A cobrança ainda não foi gerada.');
    if (!['aguardando', 'iniciado'].includes(pagamento.situacao as string)) {
      throw new ErroApi('DADOS_INVALIDOS', 'Este pagamento não está aguardando confirmação.');
    }
    if ((await ambienteAsaas()) !== 'sandbox') {
      throw new ErroApi('NAO_ENCONTRADO', 'Recurso indisponível neste ambiente.');
    }

    await confirmarPagamentoSandbox(idExterno);
    return comCors(Response.json({ ok: true }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
