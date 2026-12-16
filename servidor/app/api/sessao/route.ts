import { connection } from 'next/server';
import { respostaDeErro } from '@/lib/erros';
import { exigirUsuario } from '@/lib/sessao';

/**
 * Quem está autenticado nesta requisição, segundo o token.
 * Sem token válido: 401 com mensagem simples.
 */
export async function GET(requisicao: Request): Promise<Response> {
  // Lê cabeçalho e ambiente em tempo de execução, nunca no build.
  // Fica fora do try: a parada de pré-renderização do Next não é erro da aplicação.
  await connection();
  try {
    return Response.json({ usuario: await exigirUsuario(requisicao) });
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
