/**
 * CORS das rotas usadas pela SPA, que fica em outro domínio.
 * A origem permitida é configuração, nunca "*" com credenciais.
 */
// A comparação do navegador é exata: "https://site/" não vale para a origem "https://site".
// A barra no fim (comum ao copiar o endereço) é removida aqui, não na configuração.
// Aceita mais de um endereço, separados por vírgula. O primeiro é o oficial.
const ORIGENS_PERMITIDAS = (process.env.ORIGEM_PERMITIDA ?? '')
  .split(',')
  .map((origem) => origem.trim().replace(/\/+$/, ''))
  .filter(Boolean);
/** Endereço anterior do app: segue aceito enquanto houver quem o use, mesmo fora da configuração. */
const ORIGEM_ANTERIOR = 'https://365todosantodia.pages.dev';
/** Página de vendas: só fala com as rotas públicas de compra, nunca com as da conta. */
export const PAGINA_DE_VENDAS = 'https://lancamento.365todosantodia.com.br';
const ROTAS_DA_PAGINA = '/api/pagamentos/site';
const ORIGEM_OFICIAL = ORIGENS_PERMITIDAS[0] ?? 'http://localhost:5173';

/** Endereço oficial da SPA, usado também nos links de e-mail e nos retornos do checkout. */
export const origemPermitida = (): string => ORIGEM_OFICIAL;

/**
 * Origem devolvida no CORS: a de quem chamou, se estiver na lista; senão, a oficial.
 * Aplicada pelo proxy, o único ponto que conhece a requisição em todas as rotas.
 */
export const origemPara = (origem: string | null, caminho = ''): string => {
  if (!origem) return ORIGEM_OFICIAL;
  if (origem === PAGINA_DE_VENDAS && (caminho === ROTAS_DA_PAGINA || caminho.startsWith(`${ROTAS_DA_PAGINA}/`))) return origem;
  return origem === ORIGEM_ANTERIOR || ORIGENS_PERMITIDAS.includes(origem) ? origem : ORIGEM_OFICIAL;
};

/** Demais cabeçalhos de CORS. O `Access-Control-Allow-Origin` vem do proxy. */
export function comCors(resposta: Response): Response {
  resposta.headers.set('Vary', 'Origin');
  resposta.headers.set('Access-Control-Allow-Headers', 'authorization, content-type');
  resposta.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  // O navegador guarda a resposta do preflight: sem isso, cada chamada de dados repetia
  // o OPTIONS. Um dia é o máximo aceito pelos navegadores.
  resposta.headers.set('Access-Control-Max-Age', '86400');
  return resposta;
}

export function respostaPreflight(): Response {
  return comCors(new Response(null, { status: 204 }));
}
