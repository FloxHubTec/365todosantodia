/**
 * URLs assinadas das mídias protegidas.
 * O bucket é privado e a URL vale por poucos minutos.
 */
import { clienteServidor } from './clienteServidor';
import { ErroApi } from './erros';

export const BUCKET_MIDIAS = 'midias';
export const VALIDADE_URL_SEGUNDOS = 300;

export async function criarUrlAssinada(
  caminho: string,
  validadeSegundos: number = VALIDADE_URL_SEGUNDOS,
): Promise<string> {
  const { data, error } = await clienteServidor()
    .storage.from(BUCKET_MIDIAS)
    .createSignedUrl(caminho, validadeSegundos);
  if (error || !data?.signedUrl) {
    throw new ErroApi('INTERNO', 'Não foi possível preparar o arquivo agora.', { causa: error });
  }
  return data.signedUrl;
}
