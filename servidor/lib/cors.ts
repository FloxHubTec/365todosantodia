/**
 * CORS das rotas usadas pela SPA, que fica em outro domínio.
 * A origem permitida é configuração, nunca "*" com credenciais.
 */
const ORIGEM_PERMITIDA = process.env.ORIGEM_PERMITIDA ?? 'http://localhost:5173';

/** Endereço público da SPA, usado também nos retornos do checkout do provedor. */
export const origemPermitida = (): string => ORIGEM_PERMITIDA.replace(/\/$/, '');

export function comCors(resposta: Response): Response {
  resposta.headers.set('Access-Control-Allow-Origin', ORIGEM_PERMITIDA);
  resposta.headers.set('Vary', 'Origin');
  resposta.headers.set('Access-Control-Allow-Headers', 'authorization, content-type');
  resposta.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  return resposta;
}

export function respostaPreflight(): Response {
  return comCors(new Response(null, { status: 204 }));
}
