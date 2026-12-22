import { revalidateTag } from 'next/cache';
import { registrarEvento } from '@/lib/auditoria';
import { exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { exigirPermissaoDaOperacaoConta, executarOperacaoConta } from '@/lib/escritaConta';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo } from '@/lib/requisicao';

/** Escritas administrativas de conta, planos, assinaturas, pagamentos, avisos e fila. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirConta(requisicao);
    const corpo = await lerCorpo(requisicao);
    const operacao = String(corpo.operacao ?? '');
    const dados = corpo.dados;
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
      throw new ErroApi('DADOS_INVALIDOS', 'Informe os dados da operação.');
    }
    await exigirPermissaoDaOperacaoConta(conta, operacao, dados as Record<string, unknown>);
    const resultado = await executarOperacaoConta(conta, operacao, dados as Record<string, unknown>);
    await registrarEvento({
      categoria: 'administracao',
      acao: 'operacao_conta',
      ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
      detalhe: `Executou ${operacao} na administração.`,
      dados: { operacao },
    });
    // Cupons, análises e histórico também são lidos pelo endpoint financeiro em cache.
    if (operacao === 'colecao_salvar') revalidateTag('financeiro', 'max');
    return comCors(Response.json({ ok: true, resultado }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
