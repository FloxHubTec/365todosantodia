/**
 * Autenticação dos agendadores.
 *
 * Aceita o token local `x-servico-token` ou o `Authorization: Bearer` que a
 * Vercel envia quando CRON_SECRET está configurado. Nenhum segredo é exposto.
 */
import { ErroApi } from './erros';

export function exigirAgendador(requisicao: Request): void {
  const local = process.env.SERVICO_AGENDADOR_TOKEN;
  const cron = process.env.CRON_SECRET;
  const recebidoLocal = requisicao.headers.get('x-servico-token');
  const cabecalho = requisicao.headers.get('authorization') ?? '';
  const bearer = cabecalho.toLowerCase().startsWith('bearer ') ? cabecalho.slice(7).trim() : '';

  const localValido = Boolean(local && recebidoLocal === local);
  const cronValido = Boolean(cron && bearer === cron);
  if (!localValido && !cronValido) {
    throw new ErroApi('NAO_AUTENTICADO', 'Solicitação de agendamento não autorizada.');
  }
}
