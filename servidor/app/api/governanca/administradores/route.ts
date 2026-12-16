import { exigirMaster } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { criar, listar } from '@/lib/governancaAdmin';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';

export async function GET(requisicao: Request): Promise<Response> {
  try {
    await exigirMaster(requisicao);
    return comCors(Response.json({ administradores: await listar() }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export async function POST(requisicao: Request): Promise<Response> {
  try {
    await exigirMaster(requisicao);
    const corpo = await lerCorpo(requisicao);
    const funcoes = Array.isArray(corpo.funcaoIds) ? (corpo.funcaoIds as unknown[]).map(String) : [];
    const resultado = await criar({
      nome: textoObrigatorio(corpo, 'nome', { minimo: 2, maximo: 120 }),
      email: textoObrigatorio(corpo, 'email', { minimo: 5, maximo: 200 }),
      telefone: typeof corpo.telefone === 'string' ? corpo.telefone : '',
      departamento: textoObrigatorio(corpo, 'departamento', { minimo: 2, maximo: 120 }),
      funcaoIds: funcoes,
      motivo: textoObrigatorio(corpo, 'motivo', { minimo: 10, maximo: 500 }),
    });
    return comCors(new Response(JSON.stringify(resultado), { status: 201, headers: { 'Content-Type': 'application/json' } }));
  } catch (erro) {
    if (erro instanceof ErroApi && erro.codigo === 'DADOS_INVALIDOS') {
      return comCors(Response.json({ erro: { codigo: 'DADOS_INVALIDOS', mensagem: erro.mensagemPublica } }, { status: 400 }));
    }
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
