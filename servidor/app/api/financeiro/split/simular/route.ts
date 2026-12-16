import { clienteServidor } from '@/lib/clienteServidor';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';
import { calcularSplitPorData, type RegraSplit } from '@/lib/split';

/**
 * Simulação do split por venda. Só calcula, não grava.
 * A regra vigente é escolhida pela data da venda; a versão é gravada na venda real.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const segredo = process.env.SERVICO_AGENDADOR_TOKEN;
    if (!segredo || requisicao.headers.get('x-servico-token') !== segredo) {
      throw new ErroApi('NAO_AUTENTICADO', 'Solicitação não autorizada.');
    }
    const corpo = await lerCorpo(requisicao);
    const data = textoObrigatorio(corpo, 'data', { minimo: 10, maximo: 10 });
    const mes = Number(corpo.mes);
    const meses = Number(corpo.meses);
    const valorLiquidoCentavos = Number(corpo.valorLiquidoCentavos);
    if (!Number.isInteger(mes) || !Number.isInteger(meses) || meses < 1) {
      throw new ErroApi('DADOS_INVALIDOS', 'Informe meses inteiros.');
    }
    if (!Number.isInteger(valorLiquidoCentavos) || valorLiquidoCentavos < 0) {
      throw new ErroApi('DADOS_INVALIDOS', 'Informe o valor líquido em centavos.');
    }

    const { data: regras, error } = await clienteServidor()
      .from('regras_split_versoes')
      .select('versao, valor_fixo_centavos, vigente_desde, vigente_ate');
    if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar as regras.', { causa: error });
    const lista: RegraSplit[] = (regras ?? []).map((r) => ({
      versao: Number(r.versao),
      valorFixoCentavos: Number(r.valor_fixo_centavos),
      vigenteDesde: r.vigente_desde as string,
      vigenteAte: (r.vigente_ate as string | null) ?? null,
    }));

    const resultado = calcularSplitPorData(lista, data, mes, valorLiquidoCentavos, meses);
    if (!resultado) {
      throw new ErroApi('DADOS_INVALIDOS', 'Não há regra vigente para a data, ou o valor é insuficiente.');
    }
    return Response.json({ resultado });
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
