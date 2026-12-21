import { clienteServidor } from '@/lib/clienteServidor';
import { exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';

export function OPTIONS(): Response {
  return respostaPreflight();
}

type Dados = Record<string, unknown>;

/** Publicado, ou programado com a hora já passada. Rascunho e arquivado ficam de fora. */
function publicado(item: Dados, agora: Date): boolean {
  if (item.statusEditorial === 'publicado') return true;
  return item.statusEditorial === 'programado' && typeof item.publicarEm === 'string' && new Date(item.publicarEm) <= agora;
}

/**
 * Material editorial do Diário e do Planner para quem usa o app: perguntas
 * publicadas, categorias, programação, modelos publicados e categorias de meta.
 * Fica no painel (dados administrativos, sem leitura direta do assinante), então
 * o servidor entrega só o que já está publicado. Nada pessoal passa por aqui.
 */
export async function GET(requisicao: Request): Promise<Response> {
  try {
    await exigirConta(requisicao);
    const { data, error } = await clienteServidor()
      .from('dados_administrativos')
      .select('colecao, registro_id, dados')
      .eq('modulo', 'editorial')
      .in('colecao', ['pergunta', 'categoria_pergunta', 'programacao_pergunta', 'modelo', 'categorias_meta']);
    if (error) throw new ErroApi('INTERNO', 'Não foi possível carregar o Diário agora.', { causa: error });
    const agora = new Date();
    const linhas = (data ?? []) as Array<{ colecao: string; registro_id: string; dados: unknown }>;
    const da = (colecao: string) => linhas.filter((l) => l.colecao === colecao).map((l) => l.dados);
    const lista = (colecao: string) => {
      const itens = da(colecao);
      const ultimo = itens.at(-1);
      return Array.isArray(ultimo) ? ultimo : [];
    };
    return comCors(
      Response.json({
        perguntas: (da('pergunta') as Dados[]).filter((p) => publicado(p, agora)),
        categoriasPergunta: da('categoria_pergunta'),
        programacao: lista('programacao_pergunta'),
        modelos: (da('modelo') as Dados[]).filter((m) => publicado(m, agora)),
        categoriasMeta: lista('categorias_meta'),
      }),
    );
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
