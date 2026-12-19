import { registrarEvento } from '@/lib/auditoria';
import { exigirPermissaoNoServidor } from '@/lib/autorizacaoAdministrativa';
import { exigirMaster } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { verificarLimite } from '@/lib/limitacao';
import { listarModelosDaMeta } from '@/lib/whatsappModelos';

/**
 * Modelos de mensagem do WhatsApp na WABA (ADM Master).
 *
 * Lê a lista direto da Meta com o token do cofre. O token nunca volta ao
 * navegador e a resposta traz só o que a tela mostra. Nada é gravado aqui: a
 * administração decide, na SPA, o que aplicar aos modelos locais.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirMaster(requisicao);
    await exigirPermissaoNoServidor(conta, 'integracoes', 'gerenciar');
    if (!verificarLimite('integracoes_modelos', conta.usuario.id, 6, 60_000).permitido) {
      throw new ErroApi('LIMITE_EXCEDIDO', 'Muitas sincronizações em pouco tempo. Aguarde um momento.');
    }

    const resultado = await listarModelosDaMeta();

    await registrarEvento({
      categoria: 'administracao',
      acao: 'modelos_whatsapp_sincronizados',
      ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
      detalhe: `Consultou ${resultado.total} modelos do WhatsApp na Meta.`,
      dados: { total: resultado.total, truncado: resultado.truncado },
    });

    return comCors(Response.json(resultado));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
