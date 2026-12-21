import { clienteServidor } from '@/lib/clienteServidor';
import { assinanteDaConta, exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { preverCupom } from '@/lib/cupom';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';

/**
 * Prévia do cupom no checkout do assinante.
 *
 * Só mostra o desconto; quem decide de fato é `pagamento_iniciar`, que revalida
 * tudo antes de criar a cobrança. Nenhum valor vem do navegador.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirConta(requisicao);
    const assinante = await assinanteDaConta(conta);
    if (!assinante) throw new ErroApi('SEM_PERMISSAO', 'Sua conta não tem permissão para esta ação.');

    const corpo = await lerCorpo(requisicao);
    const planoId = textoObrigatorio(corpo, 'planoId', { minimo: 36, maximo: 36 });
    const codigo = textoObrigatorio(corpo, 'codigo', { minimo: 2, maximo: 30 }).trim().toUpperCase();

    const { data: plano, error } = await clienteServidor().from('planos').select('id, preco_centavos, meses').eq('id', planoId).maybeSingle();
    if (error) throw new ErroApi('INTERNO', 'Não foi possível conferir o plano agora.', { causa: error });
    if (!plano) throw new ErroApi('DADOS_INVALIDOS', 'Este plano não está disponível agora.');

    const previa = await preverCupom(
      codigo,
      { id: plano.id as string, precoCentavos: Number(plano.preco_centavos), meses: Number(plano.meses) },
      assinante.id,
      new Date().toISOString().slice(0, 10),
    );
    return comCors(Response.json(previa));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
