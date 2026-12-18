import { registrarEvento } from '@/lib/auditoria';
import { clienteServidor } from '@/lib/clienteServidor';
import { exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { lerCorpo, textoObrigatorio, textoOpcional } from '@/lib/requisicao';

export function OPTIONS(): Response {
  return respostaPreflight();
}

/**
 * Registra um evento de auditoria em nome da conta autenticada.
 * O ator vem sempre do token, nunca do corpo.
 * Uma operação administrativa (com módulo e alvo) exige perfil administrativo.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirConta(requisicao);
    const corpo = await lerCorpo(requisicao);
    const categoria = textoObrigatorio(corpo, 'categoria', { minimo: 2, maximo: 60 });
    const acao = textoObrigatorio(corpo, 'acao', { minimo: 2, maximo: 80 });
    const detalhe = textoOpcional(corpo, 'detalhe')?.slice(0, 500) ?? null;
    const modulo = typeof corpo.modulo === 'string' ? corpo.modulo.slice(0, 60) : null;
    const alvo =
      corpo.alvo && typeof corpo.alvo === 'object' && !Array.isArray(corpo.alvo)
        ? (corpo.alvo as Record<string, unknown>)
        : null;

    await registrarEvento({
      categoria,
      acao,
      ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
      detalhe: detalhe ?? undefined,
      origem: 'aplicativo',
      dados: modulo ? { modulo } : {},
    });

    if (modulo && alvo) {
      if (conta.tipo === 'assinante') {
        throw new ErroApi('SEM_PERMISSAO', 'Esta operação não está liberada para o seu perfil.');
      }
      const { error } = await clienteServidor().from('dados_administrativos').insert({
        modulo,
        colecao: 'operacoes',
        registro_id: crypto.randomUUID(),
        dados: {
          id: crypto.randomUUID(),
          em: new Date().toISOString(),
          autor: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
          // `por` continua gravado para os registros antigos e para leitura direta.
          por: conta.nome,
          modulo,
          acao,
          alvo,
          detalhe,
        },
      });
      if (error) throw new ErroApi('INTERNO', 'Não foi possível registrar a operação.', { causa: error });
    }

    return comCors(Response.json({ ok: true }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
