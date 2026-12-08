/** Pré-visualização administrativa (PROMPT 10, seção 21). O estado fica em `adapters/previa.ts`. */
export { confirmarPrevia, pedidoDePrevia, pedidoNaUrl, previaAtiva, type PedidoPrevia } from '@/adapters/previa';

/** Endereço do quadro: a tela real do aplicativo, marcada como prévia. */
export function enderecoDoQuadro(caminho: string, { planoId, textoAmpliado }: { planoId: string | null; textoAmpliado: boolean }): string {
  const url = new URL(caminho, 'https://previa.local');
  url.searchParams.set('previa', '1');
  if (planoId) url.searchParams.set('plano', planoId);
  if (textoAmpliado) url.searchParams.set('texto', 'ampliado');
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Só telas do aplicativo do assinante entram na prévia. */
export const caminhoDePreviaValido = (caminho: string | null): caminho is string => !!caminho && /^\/app(\/[\w\-./%]*)?(\?[\w\-=&%.]*)?$/.test(caminho) && !caminho.includes('..');
