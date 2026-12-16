import { avaliarAcessoConteudo } from '@/lib/acesso';
import { criarUrlAssinada, VALIDADE_URL_SEGUNDOS } from '@/lib/armazenamento';
import { registrarEvento } from '@/lib/auditoria';
import { clienteServidor } from '@/lib/clienteServidor';
import { exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo, textoObrigatorio } from '@/lib/requisicao';

export function OPTIONS(): Response {
  return respostaPreflight();
}

/**
 * Emite uma URL assinada de curta duração para a mídia de um conteúdo,
 * depois de verificar conta, publicação, disponibilidade e plano.
 * O motivo da recusa fica na auditoria, sem dados íntimos.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirConta(requisicao);
    const corpo = await lerCorpo(requisicao);
    const conteudoId = textoObrigatorio(corpo, 'conteudoId', { minimo: 36, maximo: 36 });

    const acesso = await avaliarAcessoConteudo(conta.usuario.id, conteudoId);
    if (!acesso.podeVer) {
      await registrarEvento({
        categoria: 'acesso',
        acao: 'acesso_midia_negado',
        ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
        alvoUsuarioId: conta.usuario.id,
        resultado: 'falha',
        detalhe: `Mídia recusada. Motivo: ${acesso.motivo}.`,
        dados: { conteudo_id: conteudoId },
      });
      throw new ErroApi('SEM_PERMISSAO', 'Este conteúdo não está liberado para a sua conta.');
    }

    const { data: conteudo, error: erroConteudo } = await clienteServidor()
      .from('conteudos')
      .select('midia_id')
      .eq('id', conteudoId)
      .maybeSingle();
    if (erroConteudo) throw new ErroApi('INTERNO', 'Não foi possível preparar o arquivo agora.', { causa: erroConteudo });
    if (!conteudo?.midia_id) throw new ErroApi('NAO_ENCONTRADO', 'Este conteúdo não tem arquivo para baixar.');

    const { data: midia, error: erroMidia } = await clienteServidor()
      .from('midias')
      .select('url, status')
      .eq('id', conteudo.midia_id)
      .maybeSingle();
    if (erroMidia) throw new ErroApi('INTERNO', 'Não foi possível preparar o arquivo agora.', { causa: erroMidia });
    if (!midia || midia.status !== 'ativo' || /^https?:\/\//.test(midia.url as string)) {
      throw new ErroApi('NAO_ENCONTRADO', 'Este arquivo ainda não está disponível para leitura protegida.');
    }

    const url = await criarUrlAssinada(midia.url as string);

    await registrarEvento({
      categoria: 'acesso',
      acao: 'acesso_midia',
      ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
      alvoUsuarioId: conta.usuario.id,
      detalhe: 'URL assinada emitida para uma mídia liberada.',
      dados: { conteudo_id: conteudoId, validade_segundos: VALIDADE_URL_SEGUNDOS },
    });

    return comCors(Response.json({ url, expiraEmSegundos: VALIDADE_URL_SEGUNDOS }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
