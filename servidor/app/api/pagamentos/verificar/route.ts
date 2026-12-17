import { consultarCobranca } from '@/lib/asaas';
import { clienteServidor } from '@/lib/clienteServidor';
import { assinanteDaConta, exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { aplicarPagamentoConfirmado } from '@/lib/pagamentoConfirmacao';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';

const CONFIRMADAS = ['CONFIRMED', 'RECEIVED'];

/**
 * Conferência sob demanda: pergunta ao provedor a situação da cobrança e, se já
 * paga, aplica a confirmação na hora. O webhook continua sendo a via principal.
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

    const externa = await consultarCobranca(idExterno);
    if (CONFIRMADAS.includes(externa.situacao)) {
      await aplicarPagamentoConfirmado(pagamentoId);
    } else {
      const { error: erroGateway } = await clienteServidor()
        .from('pagamentos_gateway')
        .update({ situacao: externa.situacao, atualizado_em: new Date().toISOString() })
        .eq('id_externo', idExterno);
      if (erroGateway) throw new ErroApi('INTERNO', 'Não foi possível atualizar a cobrança.', { causa: erroGateway });
    }

    const { data: atualizado, error: erroAtualizado } = await clienteServidor().from('pagamentos').select('*').eq('id', pagamentoId).maybeSingle();
    if (erroAtualizado) throw new ErroApi('INTERNO', 'Não foi possível ler o pagamento.', { causa: erroAtualizado });
    return comCors(Response.json(atualizado));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
