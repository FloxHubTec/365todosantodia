/**
 * Manutenção da base, exclusiva do ADM Master (não delegável).
 *
 * GET  devolve a prévia (quantos usuários, administradores, assinantes e contas de teste).
 * POST executa uma das duas ações, sempre com motivo:
 *   { acao: 'bloquear_contas_teste', motivo }
 *   { acao: 'reiniciar', motivo, confirmacao: '<e-mail do Master>' }
 *
 * A autorização é refeita aqui: o menu não é segurança.
 */
import { exigirMaster } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { bloquearContasDeTeste, previa, reiniciarBase } from '@/lib/manutencao';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';

export async function GET(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirMaster(requisicao);
    return comCors(Response.json(await previa(conta.usuario.id)));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirMaster(requisicao);
    const corpo = await lerCorpo(requisicao);
    const acao = textoObrigatorio(corpo, 'acao', { maximo: 40 });
    const motivo = textoObrigatorio(corpo, 'motivo', { minimo: 10, maximo: 500 });

    if (acao === 'bloquear_contas_teste') {
      return comCors(Response.json(await bloquearContasDeTeste(conta.usuario.id, motivo)));
    }
    if (acao === 'reiniciar') {
      const confirmacao = textoObrigatorio(corpo, 'confirmacao', { maximo: 200 });
      return comCors(Response.json(await reiniciarBase(conta.usuario.id, confirmacao, motivo)));
    }
    throw new ErroApi('DADOS_INVALIDOS', 'Ação de manutenção desconhecida.');
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
