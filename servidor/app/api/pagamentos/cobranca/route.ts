import { registrarEvento } from '@/lib/auditoria';
import { criarCobrancaPix } from '@/lib/asaas';
import { clienteServidor } from '@/lib/clienteServidor';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';

function dataFutura(dias: number): string {
  return new Date(Date.now() + dias * 86_400_000).toISOString().slice(0, 10);
}

/** Cria cobrança PIX. A confirmação só chega pelo webhook, nunca pela resposta. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const corpo = await lerCorpo(requisicao);
    const chave = textoObrigatorio(corpo, 'chaveIdempotencia', { minimo: 16, maximo: 200 });
    const pagamentoId = textoObrigatorio(corpo, 'pagamentoId', { minimo: 36, maximo: 36 });
    const valorCentavos = Number(corpo.valorCentavos);
    if (!Number.isInteger(valorCentavos) || valorCentavos <= 0) {
      throw new ErroApi('DADOS_INVALIDOS', 'Informe o valor em centavos.');
    }

    const { data: existente } = await clienteServidor()
      .from('pagamentos_gateway')
      .select('id_externo, situacao')
      .eq('chave_idempotencia', chave)
      .maybeSingle();
    if (existente) return Response.json({ idExterno: existente.id_externo, situacao: existente.situacao });

    // CPF/CNPJ, wallet e regra de split vêm do servidor, nunca do navegador.
    const cpfCnpj = process.env.ASAAS_CLIENTE_TESTE ?? '';
    if (!cpfCnpj) throw new ErroApi('INTERNO', 'O provedor ainda não está configurado para cobranças.');
    const splitCentavos = Number(process.env.ASAAS_SPLIT_FIXO_CENTAVOS ?? 0);
    const walletId = process.env.ASAAS_WALLET_ID ?? null;

    const cobranca = await criarCobrancaPix({
      chaveIdempotencia: chave,
      valorCentavos,
      vencimento: dataFutura(1),
      descricao: '365 Todo Santo Dia',
      cpfCnpj,
      splitValorFixoCentavos: splitCentavos > 0 ? splitCentavos : null,
      walletId,
    });

    await clienteServidor().from('pagamentos_gateway').insert({
      pagamento_id: pagamentoId,
      id_externo: cobranca.idExterno,
      metodo: 'pix',
      valor_centavos: valorCentavos,
      situacao: cobranca.situacao,
      chave_idempotencia: chave,
    });

    await registrarEvento({
      categoria: 'pagamento',
      acao: 'cobranca_criada',
      ator: { id: '', nome: 'servidor', perfil: 'sistema' },
      detalhe: 'Cobrança PIX criada no provedor.',
      dados: { id_externo: cobranca.idExterno },
    });

    return Response.json(cobranca, { status: 201 });
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
