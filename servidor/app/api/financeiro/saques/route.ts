import { respostaDeErro } from '@/lib/erros';
import { lerCorpo, textoObrigatorio, textoOpcional } from '@/lib/requisicao';
import { exigirMaster } from '@/lib/conta';
import { solicitarSaque } from '@/lib/saques';

/** Saque com confirmação reforçada. Exclusivo do ADM Master. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirMaster(requisicao);
    const corpo = await lerCorpo(requisicao);
    const valorCentavos = Number(corpo.valorCentavos);
    const saque = await solicitarSaque({
      chaveIdempotencia: textoObrigatorio(corpo, 'chaveIdempotencia', { minimo: 16, maximo: 200 }),
      beneficiarioId: textoObrigatorio(corpo, 'beneficiarioId', { minimo: 36, maximo: 36 }),
      valorCentavos,
      solicitadoPor: conta.nome,
      confirmadoPor: textoObrigatorio(corpo, 'confirmadoPor', { minimo: 3, maximo: 120 }),
      confirmacao: textoObrigatorio(corpo, 'confirmacao', { minimo: 8, maximo: 8 }),
      aprovadoPor: textoOpcional(corpo, 'aprovadoPor'),
    });
    return Response.json({ saque }, { status: 201 });
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
