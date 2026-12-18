import { registrarEvento } from '@/lib/auditoria';
import { ambienteAsaas, criarCobrancaPix, obterQrCodePix } from '@/lib/asaas';
import { clienteAsaasDoAssinante, carteiraDaFloxhub } from '@/lib/clienteGateway';
import { clienteServidor } from '@/lib/clienteServidor';
import { valoresEfetivos } from '@/lib/cofre';
import { assinanteDaConta, exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';

function dataFutura(dias: number): string {
  return new Date(Date.now() + dias * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Prepara a cobrança PIX do pagamento do próprio assinante e devolve o código.
 * Idempotente: a cobrança é criada uma vez e o código é relido depois.
 * A confirmação só chega pelo webhook, nunca pela resposta.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirConta(requisicao);
    const assinante = await assinanteDaConta(conta);
    if (!assinante) throw new ErroApi('SEM_PERMISSAO', 'Sua conta não tem permissão para esta ação.');

    const corpo = await lerCorpo(requisicao);
    const pagamentoId = textoObrigatorio(corpo, 'pagamentoId', { minimo: 36, maximo: 36 });
    const { data: pagamento, error: erroPagamento } = await clienteServidor()
      .from('pagamentos')
      .select('id, assinante_id, metodo, valor_centavos, situacao, chave_idempotencia, id_externo')
      .eq('id', pagamentoId)
      .eq('assinante_id', assinante.id)
      .maybeSingle();
    if (erroPagamento) throw new ErroApi('INTERNO', 'Não foi possível consultar o pagamento.', { causa: erroPagamento });
    if (!pagamento) throw new ErroApi('NAO_ENCONTRADO', 'Pagamento não encontrado.');
    if (pagamento.metodo !== 'pix') throw new ErroApi('DADOS_INVALIDOS', 'Este pagamento não é por PIX.');

    const { data: gateway, error: erroGateway } = await clienteServidor()
      .from('pagamentos_gateway')
      .select('id_externo, situacao')
      .eq('pagamento_id', pagamentoId)
      .maybeSingle();
    if (erroGateway) throw new ErroApi('INTERNO', 'Não foi possível consultar a cobrança.', { causa: erroGateway });

    let idExterno = (gateway?.id_externo as string | undefined) ?? (pagamento.id_externo as string | null) ?? null;
    if (!idExterno) {
      if (!['aguardando', 'iniciado'].includes(pagamento.situacao as string)) {
        throw new ErroApi('DADOS_INVALIDOS', 'Este pagamento não está aguardando cobrança.');
      }
      // Cliente, carteira e split vêm do servidor, nunca do navegador.
      const clienteProvedor = await clienteAsaasDoAssinante(assinante.id);
      const valores = await valoresEfetivos('asaas', ['split_fixo_centavos']);
      const splitCentavos = Number(valores.split_fixo_centavos ?? 0);
      const walletId = await carteiraDaFloxhub();

      const cobranca = await criarCobrancaPix({
        chaveIdempotencia: pagamento.chave_idempotencia as string,
        valorCentavos: Number(pagamento.valor_centavos),
        vencimento: dataFutura(1),
        descricao: '365 Todo Santo Dia',
        clienteProvedor,
        splitValorFixoCentavos: splitCentavos > 0 ? splitCentavos : null,
        walletId,
      });
      idExterno = cobranca.idExterno;

      const { error: erroInsercao } = await clienteServidor().from('pagamentos_gateway').upsert(
        {
          pagamento_id: pagamentoId,
          id_externo: cobranca.idExterno,
          metodo: 'pix',
          valor_centavos: Number(pagamento.valor_centavos),
          situacao: cobranca.situacao,
          chave_idempotencia: pagamento.chave_idempotencia as string,
        },
        { onConflict: 'chave_idempotencia' },
      );
      if (erroInsercao) throw new ErroApi('INTERNO', 'Não foi possível registrar a cobrança.', { causa: erroInsercao });
      const { error: erroVinculo } = await clienteServidor().from('pagamentos').update({ id_externo: cobranca.idExterno }).eq('id', pagamentoId);
      if (erroVinculo) throw new ErroApi('INTERNO', 'Não foi possível vincular a cobrança ao pagamento.', { causa: erroVinculo });

      await registrarEvento({
        categoria: 'pagamento',
        acao: 'cobranca_criada',
        ator: { id: conta.usuario.id, nome: assinante.nome, perfil: conta.tipo },
        detalhe: 'Cobrança PIX criada no provedor.',
        dados: { id_externo: cobranca.idExterno },
      });
    }

    const qr = await obterQrCodePix(idExterno);
    // O botão de simulação só aparece quando o próprio servidor está no Sandbox.
    return comCors(Response.json({ idExterno, ...qr, sandbox: (await ambienteAsaas()) === 'sandbox' }, { status: 201 }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
