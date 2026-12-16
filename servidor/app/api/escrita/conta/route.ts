import { registrarEvento } from '@/lib/auditoria';
import { exigirPermissaoNoServidor } from '@/lib/autorizacaoAdministrativa';
import { exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { OPERACOES_CONTA, executarOperacaoConta } from '@/lib/escritaConta';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo } from '@/lib/requisicao';

/** Escritas administrativas de conta, planos, assinaturas, pagamentos, avisos e fila. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirConta(requisicao);
    const corpo = await lerCorpo(requisicao);
    const operacao = String(corpo.operacao ?? '');
    const regra = OPERACOES_CONTA[operacao];
    if (!regra) throw new ErroApi('DADOS_INVALIDOS', 'Operação desconhecida.');
    await exigirPermissaoNoServidor(conta, regra.modulo, regra.acoes);
    const dados = corpo.dados;
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
      throw new ErroApi('DADOS_INVALIDOS', 'Informe os dados da operação.');
    }
    const resultado = await executarOperacaoConta(operacao, dados as Record<string, unknown>);
    await registrarEvento({
      categoria: 'administracao',
      acao: 'operacao_conta',
      ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
      detalhe: `Executou ${operacao} na administração.`,
      dados: { operacao },
    });
    return comCors(Response.json({ ok: true, resultado }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
