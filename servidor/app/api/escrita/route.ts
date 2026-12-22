import { revalidateTag } from 'next/cache';
import { registrarEvento } from '@/lib/auditoria';
import { exigirPermissaoNoServidor } from '@/lib/autorizacaoAdministrativa';
import { exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { exigirExclusaoPermitida, passaPorPublicacao, permissaoDaEntidade, removerEntidade, salvarEntidade, salvarHistoricoEditorial } from '@/lib/escritaAdministrativa';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo } from '@/lib/requisicao';

/**
 * Escrita editorial e administrativa feita no servidor, com a permissão
 * conferida e a operação registrada. Nenhuma chave privilegiada chega ao navegador.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirConta(requisicao);
    const corpo = await lerCorpo(requisicao);
    const entidade = String(corpo.entidade ?? '');
    const permissao = permissaoDaEntidade(entidade);
    if (!permissao) throw new ErroApi('DADOS_INVALIDOS', 'Entidade desconhecida.');
    const [modulo] = permissao;
    const remover = corpo.remover === true;
    await exigirPermissaoNoServidor(conta, modulo, remover ? (passaPorPublicacao(entidade) ? ['excluir'] : ['editar', 'excluir']) : ['criar', 'editar']);

    if (remover) {
      const id = String(corpo.id ?? '').trim();
      if (!id) throw new ErroApi('DADOS_INVALIDOS', 'Informe o item a remover.');
      await exigirExclusaoPermitida(entidade, id, conta.tipo === 'master');
      await removerEntidade(entidade, id);
      const historico = corpo.historico;
      if (historico && typeof historico === 'object' && !Array.isArray(historico)) {
        const h = historico as Record<string, unknown>;
        if (h.alteracao && typeof h.alteracao === 'object') {
          await salvarHistoricoEditorial(h.alteracao as Record<string, unknown>, h.versaoAnterior as Record<string, unknown> | undefined);
        }
      }
      await registrarEvento({
        categoria: 'administracao',
        acao: 'item_removido',
        ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
        detalhe: `Removeu um item de ${entidade}.`,
        dados: { entidade, item_id: id },
      });
    } else {
      const dados = corpo.dados;
      // Listas editoriais (mensagens, canais, calendário) são arrays legítimos.
      if (!dados || typeof dados !== 'object') {
        throw new ErroApi('DADOS_INVALIDOS', 'Informe os dados da operação.');
      }
      await salvarEntidade(entidade, dados as Record<string, unknown>);
      const historico = corpo.historico;
      if (historico && typeof historico === 'object' && !Array.isArray(historico)) {
        const h = historico as Record<string, unknown>;
        if (h.alteracao && typeof h.alteracao === 'object') {
          await salvarHistoricoEditorial(h.alteracao as Record<string, unknown>, h.versaoAnterior as Record<string, unknown> | undefined);
        }
      }
      await registrarEvento({
        categoria: 'administracao',
        acao: 'item_salvo',
        ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
        detalhe: `Salvou um item de ${entidade}.`,
        dados: { entidade },
      });
    }
    // Coleções administrativas do financeiro (ajustes, cupons, histórico) também são lidas
    // pelo endpoint em cache: qualquer escrita administrativa invalida a marca.
    revalidateTag('financeiro', 'max');
    return comCors(Response.json({ ok: true }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
