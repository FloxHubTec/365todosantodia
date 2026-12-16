import { registrarEvento } from '@/lib/auditoria';
import { exigirPermissaoNoServidor } from '@/lib/autorizacaoAdministrativa';
import { exigirMaster } from '@/lib/conta';
import { listarSituacao, removerCredencial, salvarCredencial } from '@/lib/cofre';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { verificarLimite } from '@/lib/limitacao';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';

/**
 * Gestão das credenciais das integrações (ADM Master).
 *
 * A leitura devolve só situação, dica e histórico. A gravação cifra no servidor.
 * O valor nunca volta ao navegador nem entra na auditoria.
 */
export async function GET(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirMaster(requisicao);
    await exigirPermissaoNoServidor(conta, 'integracoes', 'visualizar');
    return comCors(Response.json({ integracoes: await listarSituacao() }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirMaster(requisicao);
    await exigirPermissaoNoServidor(conta, 'integracoes', 'gerenciar');
    if (!verificarLimite('integracoes', conta.usuario.id, 30, 60_000).permitido) {
      throw new ErroApi('LIMITE_EXCEDIDO', 'Muitas alterações em pouco tempo. Aguarde um momento.');
    }

    const corpo = await lerCorpo(requisicao);
    const servico = textoObrigatorio(corpo, 'servico', { maximo: 60 });
    const campo = textoObrigatorio(corpo, 'campo', { maximo: 60 });
    const motivo = textoObrigatorio(corpo, 'motivo', { minimo: 10, maximo: 500 });
    const remover = corpo.remover === true;

    if (remover) {
      await removerCredencial(servico, campo);
    } else {
      const valor = textoObrigatorio(corpo, 'valor', { minimo: 1, maximo: 4096 });
      await salvarCredencial({ servico, campo, valor, por: conta.usuario.id });
    }

    await registrarEvento({
      categoria: 'administracao',
      acao: remover ? 'credencial_removida' : 'credencial_atualizada',
      ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
      detalhe: `${remover ? 'Removeu' : 'Atualizou'} a credencial ${campo} da integração ${servico}.`,
      dados: { servico, campo, motivo },
    });

    return comCors(Response.json({ ok: true }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
