import { comCors, respostaPreflight } from '@/lib/cors';
import { exigirMaster } from '@/lib/conta';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo, textoObrigatorio, textoOpcional } from '@/lib/requisicao';
import { criarSessao, listarSessoes, resolverAlvo } from '@/lib/suporte';

export function OPTIONS(): Response {
  return respostaPreflight();
}

/** Sessões de suporte abertas pela conta atual. */
export async function GET(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirMaster(requisicao);
    return comCors(Response.json({ sessoes: await listarSessoes(conta) }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

/** Abre uma sessão de suporte somente leitura. Exclusivo do ADM Master. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirMaster(requisicao);
    const corpo = await lerCorpo(requisicao);
    const tipo = textoObrigatorio(corpo, 'tipo');
    if (tipo !== 'assinante' && tipo !== 'administrador') {
      throw new ErroApi('DADOS_INVALIDOS', 'Escolha o tipo da conta.');
    }
    const alvo = await resolverAlvo(tipo, textoObrigatorio(corpo, 'alvoId', { minimo: 36, maximo: 36 }));
    const sessao = await criarSessao(conta, {
      alvoUsuarioId: alvo.usuarioId,
      motivo: textoObrigatorio(corpo, 'motivo', { minimo: 10, maximo: 500 }),
      chamadoId: textoOpcional(corpo, 'chamadoId'),
    });
    return comCors(Response.json({ sessao }, { status: 201 }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
