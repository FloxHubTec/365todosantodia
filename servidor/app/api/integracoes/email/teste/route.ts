import { registrarEvento } from '@/lib/auditoria';
import { exigirPermissaoNoServidor } from '@/lib/autorizacaoAdministrativa';
import { clienteServidor } from '@/lib/clienteServidor';
import { exigirMaster } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { lerModeloEmailParaTeste, problemaNoDestino, renderizarComExemplos } from '@/lib/emailModelos';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { verificarLimite } from '@/lib/limitacao';
import { enviarEmail } from '@/lib/mensageria';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';

/**
 * Envio de teste de um modelo de e-mail (ADM Master).
 *
 * Lê o modelo guardado e renderiza as variáveis com valores de exemplo do
 * próprio servidor. O texto digitado no navegador não entra na mensagem.
 * Não entra na fila das automações e não conta como comunicação.
 * O endereço de destino não vai para a auditoria nem para os logs.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirMaster(requisicao);
    await exigirPermissaoNoServidor(conta, 'integracoes', 'gerenciar');
    if (!verificarLimite('integracoes_teste_email', conta.usuario.id, 3, 60_000).permitido) {
      throw new ErroApi('LIMITE_EXCEDIDO', 'Muitos testes em pouco tempo. Aguarde um momento.');
    }

    const corpo = await lerCorpo(requisicao);
    const modeloId = textoObrigatorio(corpo, 'modeloId', { maximo: 120 });
    const email = textoObrigatorio(corpo, 'email', { maximo: 254 });
    const problema = problemaNoDestino(email);
    if (problema) throw new ErroApi('DADOS_INVALIDOS', problema);

    const cliente = clienteServidor();
    const { data: linha, error } = await cliente
      .from('dados_administrativos')
      .select('dados')
      .eq('modulo', 'automacoes')
      .eq('colecao', 'modelos')
      .eq('registro_id', modeloId)
      .maybeSingle();
    if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar o modelo.', { causa: error });
    const leitura = lerModeloEmailParaTeste(linha?.dados);
    if (!leitura.ok) throw new ErroApi('DADOS_INVALIDOS', leitura.motivo);

    const idMensagem = await enviarEmail({
      para: email,
      assunto: leitura.modelo.titulo,
      texto: renderizarComExemplos(leitura.modelo.texto),
      chaveIdempotencia: crypto.randomUUID(),
    });
    if (!idMensagem) throw new ErroApi('DADOS_INVALIDOS', 'O canal de e-mail ainda não tem as credenciais no servidor.');

    await registrarEvento({
      categoria: 'administracao',
      acao: 'teste_email_enviado',
      ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
      detalhe: `Enviou um e-mail de teste com o modelo ${leitura.modelo.nome}.`,
      dados: { modelo: leitura.modelo.nome },
    });

    return comCors(Response.json({ ok: true, mensagem: 'E-mail de teste enviado.', idMensagem }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
