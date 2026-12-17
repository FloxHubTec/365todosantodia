import { consultarCobranca, consultarEstornos } from '@/lib/asaas';
import { clienteServidor } from '@/lib/clienteServidor';
import { assinanteDaConta, exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { aplicarPagamentoConfirmado, aplicarSituacaoExterna } from '@/lib/pagamentoConfirmacao';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';

const CONFIRMADAS = ['CONFIRMED', 'RECEIVED'];

/** Situações do provedor que encerram o pagamento de outra forma. */
function situacaoInternaDoProvedor(situacao: string): string | null {
  if (situacao === 'REFUNDED') return 'reembolsado';
  if (situacao === 'CHARGEBACK_REQUESTED' || situacao === 'CHARGEBACK_DISPUTE') return 'contestacao';
  return null;
}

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
    const interna = situacaoInternaDoProvedor(externa.situacao);
    if (CONFIRMADAS.includes(externa.situacao)) {
      await aplicarPagamentoConfirmado(pagamentoId);
    } else if (interna) {
      // Estorno/contestação feitos no provedor refletem no pedido mesmo que o
      // webhook correspondente tenha sido perdido ou ainda esteja na fila.
      const estornos = interna === 'reembolsado' ? await consultarEstornos(idExterno) : [];
      const valorCentavos = estornos.reduce((soma, e) => soma + (e.valorCentavos ?? 0), 0) || null;
      await aplicarSituacaoExterna(pagamentoId, interna, { idExterno, valorCentavos });
    }

    const situacaoGateway = interna ?? externa.situacao;
    const { error: erroGateway } = await clienteServidor()
      .from('pagamentos_gateway')
      .update({ situacao: situacaoGateway, atualizado_em: new Date().toISOString() })
      .eq('pagamento_id', pagamentoId);
    if (erroGateway) throw new ErroApi('INTERNO', 'Não foi possível atualizar a cobrança.', { causa: erroGateway });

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
