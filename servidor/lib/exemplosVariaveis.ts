/**
 * Valores de exemplo das variáveis autorizadas dos modelos de mensagem.
 * Nenhum dado de pessoa é usado: serve para prévia e para testes de envio.
 * O link de exemplo acompanha a origem pública configurada no servidor.
 */
import { origemPermitida } from './cors';

export const EXEMPLOS_VARIAVEIS: Record<string, string> = {
  primeiro_nome: 'Maria',
  plano: 'Plano Anual',
  vencimento: '05/12/2027',
  conteudo: 'Preparar o coração no Advento',
  numero_assinante: '365-12345678',
  link: `${origemPermitida()}/app/hoje`,
  instituicao: '365 Todo Santo Dia',
};

/** Valor de exemplo de uma variável, só para nomes realmente conhecidos. */
export function exemploDaVariavel(nome: string): string {
  return Object.hasOwn(EXEMPLOS_VARIAVEIS, nome) ? (EXEMPLOS_VARIAVEIS[nome] as string) : `Exemplo de ${nome}`;
}
