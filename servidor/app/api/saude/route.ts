import { respostaDeErro } from '@/lib/erros';

/**
 * Situação do servidor. Sem dados pessoais e sem valores de configuração:
 * apenas o estado do serviço e o horário da resposta.
 */
export function GET(): Response {
  try {
    return Response.json({
      situacao: 'ok',
      servico: '365-servidor',
      horario: new Date().toISOString(),
    });
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
