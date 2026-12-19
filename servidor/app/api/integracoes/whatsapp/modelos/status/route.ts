import { registrarEvento } from '@/lib/auditoria';
import { exigirPermissaoNoServidor } from '@/lib/autorizacaoAdministrativa';
import { clienteServidor } from '@/lib/clienteServidor';
import { exigirMaster } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { verificarLimite } from '@/lib/limitacao';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';
import { consultarModeloNaMeta, lerModeloParaStatus } from '@/lib/whatsappModelos';

/**
 * Situação de um modelo do WhatsApp na WABA (ADM Master).
 *
 * Consulta a Meta pelo nome e idioma do modelo guardado e devolve os detalhes
 * (situação, motivo da recusa, qualidade, categoria, data). O token fica no
 * servidor. Nada é gravado aqui: a SPA aplica o resultado ao modelo local.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirMaster(requisicao);
    await exigirPermissaoNoServidor(conta, 'integracoes', 'gerenciar');
    if (!verificarLimite('integracoes_modelo_status', conta.usuario.id, 10, 60_000).permitido) {
      throw new ErroApi('LIMITE_EXCEDIDO', 'Muitas consultas em pouco tempo. Aguarde um momento.');
    }

    const corpo = await lerCorpo(requisicao);
    const modeloId = textoObrigatorio(corpo, 'modeloId', { maximo: 120 });
    const cliente = clienteServidor();
    const { data: linha, error } = await cliente
      .from('dados_administrativos')
      .select('dados')
      .eq('modulo', 'automacoes')
      .eq('colecao', 'modelos')
      .eq('registro_id', modeloId)
      .maybeSingle();
    if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar o modelo.', { causa: error });

    const leitura = lerModeloParaStatus(linha?.dados);
    if (!leitura.ok) throw new ErroApi('DADOS_INVALIDOS', leitura.motivo);

    const modelo = await consultarModeloNaMeta(leitura.nome, leitura.idioma);

    await registrarEvento({
      categoria: 'administracao',
      acao: 'modelo_whatsapp_status_consultado',
      ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
      detalhe: `Consultou a situação de ${leitura.nome} (${leitura.idioma}) na Meta: ${modelo ? modelo.situacao : 'não encontrado'}.`,
      dados: { nome: leitura.nome, idioma: leitura.idioma, situacao: modelo?.situacao ?? null },
    });

    return comCors(
      Response.json({
        encontrado: Boolean(modelo),
        modelo,
        aviso: modelo ? null : 'Este modelo não foi encontrado na conta comercial com esse nome e idioma.',
      }),
    );
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
