import { comCors, respostaPreflight } from '@/lib/cors';
import { clienteServidor } from '@/lib/clienteServidor';
import { exigirConta } from '@/lib/conta';
import { respostaDeErro } from '@/lib/erros';

export function OPTIONS(): Response {
  return respostaPreflight();
}

/** Histórico do assinante da sessão: só os próprios registros pela RLS. */
export async function GET(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirConta(requisicao);
    const { data: assinante } = await clienteServidor()
      .from('assinantes')
      .select('id')
      .eq('usuario_id', conta.usuario.id)
      .maybeSingle();
    if (!assinante) return comCors(Response.json({ distribuicoes: [] }));
    const { data, error } = await clienteServidor()
      .from('distribuicoes_conteudo')
      .select('data, espaco, conteudo_id, regra, origem, criada_em')
      .eq('assinante_id', assinante.id)
      .order('data', { ascending: false })
      .limit(500);
    if (error) throw error;
    return comCors(Response.json({ distribuicoes: data ?? [] }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
