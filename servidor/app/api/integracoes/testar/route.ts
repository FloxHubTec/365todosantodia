import { registrarEvento } from '@/lib/auditoria';
import { exigirPermissaoNoServidor } from '@/lib/autorizacaoAdministrativa';
import { exigirMaster } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { verificarLimite } from '@/lib/limitacao';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';
import { testarConexao } from '@/lib/testeIntegracao';

/** Teste de conexão somente leitura. A credencial é usada em memória e não volta. */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirMaster(requisicao);
    await exigirPermissaoNoServidor(conta, 'integracoes', 'gerenciar');
    if (!verificarLimite('integracoes_teste', conta.usuario.id, 10, 60_000).permitido) {
      throw new ErroApi('LIMITE_EXCEDIDO', 'Muitos testes em pouco tempo. Aguarde um momento.');
    }

    const corpo = await lerCorpo(requisicao);
    const servico = textoObrigatorio(corpo, 'servico', { maximo: 60 });
    const resultado = await testarConexao(servico);

    await registrarEvento({
      categoria: 'administracao',
      acao: 'integracao_testada',
      ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
      resultado: resultado.ok ? 'sucesso' : 'falha',
      detalhe: `Testou a conexão da integração ${servico}: ${resultado.ok ? 'confirmada' : 'não confirmada'}.`,
      dados: { servico },
    });

    return comCors(Response.json(resultado));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
