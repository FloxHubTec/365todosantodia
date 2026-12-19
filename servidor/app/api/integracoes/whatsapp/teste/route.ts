import { registrarEvento } from '@/lib/auditoria';
import { exigirPermissaoNoServidor } from '@/lib/autorizacaoAdministrativa';
import { telefoneParaWhatsapp } from '@/lib/automacoes';
import { clienteServidor } from '@/lib/clienteServidor';
import { exigirMaster } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { verificarLimite } from '@/lib/limitacao';
import { enviarWhatsapp } from '@/lib/mensageria';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';
import { lerModeloParaTeste } from '@/lib/whatsappModelos';

/**
 * Envio de teste de um modelo do WhatsApp (ADM Master).
 *
 * Lê o modelo guardado e o telefone do cadastro da assinante. Os parâmetros
 * saem de valores de exemplo do próprio servidor, nunca de texto digitado no
 * navegador. Não entra na fila das automações e não conta como comunicação.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirMaster(requisicao);
    await exigirPermissaoNoServidor(conta, 'integracoes', 'gerenciar');
    if (!verificarLimite('integracoes_teste_whatsapp', conta.usuario.id, 3, 60_000).permitido) {
      throw new ErroApi('LIMITE_EXCEDIDO', 'Muitos testes em pouco tempo. Aguarde um momento.');
    }

    const corpo = await lerCorpo(requisicao);
    const modeloId = textoObrigatorio(corpo, 'modeloId', { maximo: 120 });
    const usuarioId = textoObrigatorio(corpo, 'usuarioId', { maximo: 60 });
    const cliente = clienteServidor();

    const { data: linha, error } = await cliente
      .from('dados_administrativos')
      .select('dados')
      .eq('modulo', 'automacoes')
      .eq('colecao', 'modelos')
      .eq('registro_id', modeloId)
      .maybeSingle();
    if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar o modelo.', { causa: error });
    const leitura = lerModeloParaTeste(linha?.dados);
    if (!leitura.ok) throw new ErroApi('DADOS_INVALIDOS', leitura.motivo);

    const { data: usuario, error: erroUsuario } = await cliente.from('usuarios').select('telefone').eq('id', usuarioId).maybeSingle();
    if (erroUsuario) throw new ErroApi('INTERNO', 'Não foi possível consultar a assinante.', { causa: erroUsuario });
    if (!usuario) throw new ErroApi('NAO_ENCONTRADO', 'A assinante escolhida não existe.');
    const para = telefoneParaWhatsapp(usuario.telefone as string | null);
    if (!para) throw new ErroApi('DADOS_INVALIDOS', 'A assinante escolhida não tem telefone válido para o WhatsApp.');

    const idMensagem = await enviarWhatsapp({
      para,
      modelo: leitura.modelo.nome,
      idioma: leitura.modelo.idioma,
      formato: leitura.modelo.formato,
      parametros: leitura.modelo.parametros,
      chaveIdempotencia: crypto.randomUUID(),
    });
    if (!idMensagem) throw new ErroApi('DADOS_INVALIDOS', 'O canal do WhatsApp ainda não tem as credenciais no servidor.');

    await registrarEvento({
      categoria: 'administracao',
      acao: 'teste_whatsapp_enviado',
      ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
      alvoUsuarioId: usuarioId,
      detalhe: `Enviou uma mensagem de teste pelo WhatsApp com o modelo ${leitura.modelo.nome}.`,
      dados: { modelo: leitura.modelo.nome, idioma: leitura.modelo.idioma },
    });

    return comCors(Response.json({ ok: true, mensagem: 'Mensagem de teste enviada pelo WhatsApp.', idMensagem }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
