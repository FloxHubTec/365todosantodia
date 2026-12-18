import { registrarEvento } from '@/lib/auditoria';
import { criarCheckout } from '@/lib/asaas';
import { carteiraDaFloxhub } from '@/lib/clienteGateway';
import { clienteServidor } from '@/lib/clienteServidor';
import { valoresEfetivos } from '@/lib/cofre';
import { assinanteDaConta, exigirConta } from '@/lib/conta';
import { comCors, origemPermitida, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';

/**
 * Checkout hospedado pelo Asaas para o cartão do próprio assinante.
 * Devolve só o endereço seguro: nenhum dado de cartão passa por aqui.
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
      .select('id, assinante_id, metodo, valor_centavos, situacao, parcelas, condicoes')
      .eq('id', pagamentoId)
      .eq('assinante_id', assinante.id)
      .maybeSingle();
    if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar o pagamento.', { causa: error });
    if (!pagamento) throw new ErroApi('NAO_ENCONTRADO', 'Pagamento não encontrado.');
    if (pagamento.metodo !== 'cartao') throw new ErroApi('DADOS_INVALIDOS', 'Este pagamento não é por cartão.');
    if (!['aguardando', 'iniciado'].includes(pagamento.situacao as string)) {
      throw new ErroApi('DADOS_INVALIDOS', 'Este pagamento não está aguardando cobrança.');
    }

    const { data: gateway, error: erroGateway } = await clienteServidor()
      .from('pagamentos_gateway')
      .select('id_externo, link')
      .eq('pagamento_id', pagamentoId)
      .maybeSingle();
    if (erroGateway) throw new ErroApi('INTERNO', 'Não foi possível consultar a cobrança.', { causa: erroGateway });

    const condicoes = (pagamento.condicoes ?? {}) as Record<string, unknown>;
    const planoNome = typeof condicoes.planoNome === 'string' ? condicoes.planoNome : '365 Todo Santo Dia';
    const planoId = typeof condicoes.planoId === 'string' ? condicoes.planoId : '';
    const app = origemPermitida();
    // O Asaas recusa endereços de retorno que não sejam públicos e HTTPS.
    if (!app.startsWith('https://')) {
      throw new ErroApi('INTERNO', 'O endereço público do aplicativo não está configurado para o pagamento com cartão.');
    }

    const urlSalva = gateway?.link as string | undefined;
    let url: string;
    if (urlSalva) {
      // Checkout já criado: o mesmo link é reaproveitado, sem duplicar.
      url = urlSalva;
    } else {
      const { data: plano } = planoId
        ? await clienteServidor().from('planos').select('parcelas_maximas').eq('id', planoId).maybeSingle()
        : { data: null };
      // Carteira e parte fixa vêm do servidor, nunca do navegador. A cobrança é
      // criada pela conta do 365 e o split vai para a carteira da FloxHub.
      const valores = await valoresEfetivos('asaas', ['split_fixo_centavos']);
      const splitCentavos = Number(valores.split_fixo_centavos ?? 0);
      const walletId = await carteiraDaFloxhub();
      const criado = await criarCheckout({
        valorCentavos: Number(pagamento.valor_centavos),
        maxParcelas: Math.max(1, Number(plano?.parcelas_maximas ?? pagamento.parcelas ?? 1)),
        descricao: planoNome,
        chaveIdempotencia: `${pagamentoId}:checkout`,
        sucessoUrl: `${app}/app/checkout/${pagamentoId}/resultado`,
        canceladoUrl: `${app}/app/checkout/${pagamentoId}/cartao`,
        expiradoUrl: `${app}/app/checkout/${pagamentoId}/cartao`,
        splitValorFixoCentavos: splitCentavos > 0 ? splitCentavos : null,
        walletId,
      });
      url = criado.url;

      const { error: erroInsercao } = await clienteServidor().from('pagamentos_gateway').upsert(
        {
          pagamento_id: pagamentoId,
          id_externo: criado.idExterno,
          link: criado.url,
          metodo: 'cartao',
          valor_centavos: Number(pagamento.valor_centavos),
          situacao: 'PENDING',
          chave_idempotencia: `${pagamentoId}:checkout`,
        },
        { onConflict: 'chave_idempotencia' },
      );
      if (erroInsercao) throw new ErroApi('INTERNO', 'Não foi possível registrar a cobrança.', { causa: erroInsercao });
      const { error: erroVinculo } = await clienteServidor().from('pagamentos').update({ id_externo: criado.idExterno }).eq('id', pagamentoId);
      if (erroVinculo) throw new ErroApi('INTERNO', 'Não foi possível vincular a cobrança ao pagamento.', { causa: erroVinculo });

      await registrarEvento({
        categoria: 'pagamento',
        acao: 'checkout_criado',
        ator: { id: conta.usuario.id, nome: assinante.nome, perfil: conta.tipo },
        detalhe: 'Checkout de cartão criado no provedor.',
        dados: { id_externo: criado.idExterno },
      });
    }

    return comCors(Response.json({ url }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
