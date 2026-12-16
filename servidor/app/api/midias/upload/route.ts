import { BUCKET_MIDIAS } from '@/lib/armazenamento';
import { registrarEvento } from '@/lib/auditoria';
import { exigirPermissaoNoServidor } from '@/lib/autorizacaoAdministrativa';
import { clienteServidor } from '@/lib/clienteServidor';
import { exigirConta } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { ErroApi, respostaDeErro } from '@/lib/erros';

/** Limite do arquivo enviado pela equipe. */
const LIMITE_BYTES = 50 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function OPTIONS(): Response {
  return respostaPreflight();
}

/**
 * Recebe o arquivo de uma mídia e o guarda no bucket privado.
 * Devolve o caminho interno, que a leitura depois troca por URL assinada.
 */
export async function POST(requisicao: Request): Promise<Response> {
  try {
    const conta = await exigirConta(requisicao);
    await exigirPermissaoNoServidor(conta, 'midias', ['criar', 'editar']);

    let formulario: FormData;
    try {
      formulario = await requisicao.formData();
    } catch {
      throw new ErroApi('DADOS_INVALIDOS', 'Envie o arquivo da mídia.');
    }
    const arquivo = formulario.get('arquivo');
    const midiaId = String(formulario.get('midiaId') ?? '');
    const versao = Number(formulario.get('versao') ?? 1);
    if (!(arquivo instanceof File)) throw new ErroApi('DADOS_INVALIDOS', 'Envie o arquivo da mídia.');
    if (!UUID.test(midiaId)) throw new ErroApi('DADOS_INVALIDOS', 'Identificador de mídia inválido.');
    if (!Number.isInteger(versao) || versao < 1) throw new ErroApi('DADOS_INVALIDOS', 'Versão de mídia inválida.');
    if (arquivo.size === 0) throw new ErroApi('DADOS_INVALIDOS', 'O arquivo está vazio.');
    if (arquivo.size > LIMITE_BYTES) throw new ErroApi('DADOS_INVALIDOS', 'O arquivo passou do limite de 50 MB.');

    const nome = (arquivo.name || 'arquivo').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-120);
    const caminho = `${midiaId}/${versao}/${nome}`;
    const { error } = await clienteServidor()
      .storage.from(BUCKET_MIDIAS)
      .upload(caminho, arquivo, { contentType: arquivo.type || 'application/octet-stream', upsert: true });
    if (error) throw new ErroApi('INTERNO', 'Não foi possível guardar o arquivo agora.', { causa: error });

    await registrarEvento({
      categoria: 'administracao',
      acao: 'midia_enviada',
      ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
      detalhe: 'Arquivo de mídia enviado para o armazenamento protegido.',
      dados: { midia_id: midiaId, versao },
    });
    return comCors(Response.json({ caminho }));
  } catch (erro) {
    return comCors(respostaDeErro(erro));
  }
}
