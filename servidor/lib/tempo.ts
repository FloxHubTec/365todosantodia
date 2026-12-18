/**
 * Medição de tempo das rotas.
 *
 * O cabeçalho `Server-Timing` aparece na aba Network do DevTools e separa o tempo do
 * servidor (autorização, banco) do tempo de renderização do navegador. O log técnico
 * guarda a mesma medição no servidor. Nada é medido como evento de auditoria.
 */

export const agora = (): number => performance.now();

/** Milissegundos inteiros entre um marco e agora. */
export const desde = (inicio: number): number => Math.round(performance.now() - inicio);

/** Acrescenta ao resposta o cabeçalho Server-Timing com cada etapa medida. */
export function comTempos(resposta: Response, tempos: Record<string, number>): Response {
  const valor = Object.entries(tempos)
    .map(([nome, ms]) => `${nome};dur=${ms}`)
    .join(', ');
  if (valor) resposta.headers.set('Server-Timing', valor);
  return resposta;
}

/** Log técnico curto no servidor; os testes não imprimem. */
export function registrarTempo(rota: string, tempos: Record<string, number>): void {
  if (process.env.NODE_ENV === 'test') return;
  const detalhe = Object.entries(tempos)
    .map(([nome, ms]) => `${nome}=${ms}ms`)
    .join(' ');
  console.info(`[tempo] ${rota} ${detalhe}`);
}
