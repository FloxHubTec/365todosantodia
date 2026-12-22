import { clienteServidor } from '@/lib/clienteServidor';
import { assinanteDaConta, exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ofertaAutomaticaDoPix, preverCupom } from '@/lib/cupom';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';

/**
 * Prévia do cupom no checkout do assinante.
 *
 * Só mostra o desconto; quem decide de fato é `pagamento_iniciar`, que revalida
 * tudo antes de criar a cobrança. Sem código, devolve a oferta automática do PIX. Nenhum valor vem do navegador.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirConta(requisicao);
    const assinante = await assinanteDaConta(conta);
    if (!assinante) throw new ErroApi('SEM_PERMISSAO', 'Sua conta não tem permissão para esta ação.');

    const corpo = await lerCorpo(requisicao);
    const planoId = textoObrigatorio(corpo, 'planoId', { minimo: 36, maximo: 36 });
    const codigo = corpo.codigo ? textoObrigatorio(corpo, 'codigo', { minimo: 2, maximo: 30 }).trim().toUpperCase() : '';
    const metodo = corpo.metodo === 'pix' || corpo.metodo === 'cartao' ? corpo.metodo : null;

    const { data: plano, error } = await clienteServidor().from('planos').select('id, preco_centavos, meses').eq('id', planoId).maybeSingle();
    if (error) throw new ErroApi('INTERNO', 'Não foi possível conferir o plano agora.', { causa: error });
    if (!plano) throw new ErroApi('DADOS_INVALIDOS', 'Este plano não está disponível agora.');

    const alvo = { id: plano.id as string, precoCentavos: Number(plano.preco_centavos), meses: Number(plano.meses) };
    const hoje = new Date().toISOString().slice(0, 10);
    const semOferta = { valido: false, motivo: null, descontoCentavos: 0, finalCentavos: alvo.precoCentavos };
    const previa = codigo
      ? await preverCupom(codigo, alvo, assinante.id, hoje, metodo)
      : ((metodo === 'pix' ? await ofertaAutomaticaDoPix(alvo, assinante.id, hoje) : null) ?? semOferta);
    return comCors(Response.json(previa));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
