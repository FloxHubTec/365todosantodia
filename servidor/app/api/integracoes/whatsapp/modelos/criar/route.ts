import { registrarEvento } from '@/lib/auditoria';
import { exigirPermissaoNoServidor } from '@/lib/autorizacaoAdministrativa';
import { clienteServidor } from '@/lib/clienteServidor';
import { exigirMaster } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { verificarLimite } from '@/lib/limitacao';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';
import { criarModeloNaMeta, editarModeloNaMeta, lerModeloParaCriar } from '@/lib/whatsappModelos';

/**
 * Criação de um modelo do WhatsApp na WABA (ADM Master).
 *
 * Lê o modelo guardado em `dados_administrativos`, confere tudo de novo no
 * servidor e chama a Meta com o token do cofre. A Meta analisa o conteúdo antes
 * de aprovar. Nada é gravado aqui: a SPA aplica o identificador e a situação ao
 * modelo local, com o histórico de versões.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirMaster(requisicao);
    await exigirPermissaoNoServidor(conta, 'integracoes', 'gerenciar');
    if (!verificarLimite('integracoes_modelo_criar', conta.usuario.id, 3, 60_000).permitido) {
      throw new ErroApi('LIMITE_EXCEDIDO', 'Muitos envios em pouco tempo. Aguarde um momento.');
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

    const leitura = lerModeloParaCriar(linha?.dados);
    if (!leitura.ok) throw new ErroApi('DADOS_INVALIDOS', leitura.motivo);

    const idMeta = leitura.modelo.idMeta;
    const criado = idMeta ? await editarModeloNaMeta(idMeta, leitura.modelo) : await criarModeloNaMeta(leitura.modelo);

    await registrarEvento({
      categoria: 'administracao',
      acao: idMeta ? 'modelo_whatsapp_reenviado_meta' : 'modelo_whatsapp_enviado_meta',
      ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
      detalhe: `${idMeta ? 'Reenviou' : 'Enviou'} o modelo ${criado.nome} (${criado.idioma}) para a Meta.`,
      dados: { nome: criado.nome, idioma: criado.idioma, categoria: criado.categoria, idMeta: criado.idMeta },
    });

    return comCors(
      Response.json({
        ok: true,
        mensagem: idMeta
          ? 'Modelo corrigido e reenviado para a Meta. A aprovação pode levar alguns minutos.'
          : 'Modelo enviado para a Meta. A aprovação pode levar alguns minutos.',
        idMeta: criado.idMeta,
        situacao: criado.situacao,
        categoria: criado.categoria,
      }),
    );
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
