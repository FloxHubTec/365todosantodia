/**
 * Log técnico do servidor.
 *
 * Só entram identificadores, códigos, contagens e nomes de eventos. Nunca passe
 * texto digitado pela pessoa, conteúdo do diário, humor, dados financeiros
 * protegidos, credenciais ou qualquer dado pessoal.
 */

export type NivelLog = 'info' | 'aviso' | 'erro';
export type ValorTecnico = string | number | boolean | null | undefined;

function linha(nivel: NivelLog, evento: string, dados: Record<string, ValorTecnico>): string {
  return JSON.stringify({ horario: new Date().toISOString(), nivel, evento, ...dados });
}

export function registrar(nivel: NivelLog, evento: string, dados: Record<string, ValorTecnico> = {}): void {
  const texto = linha(nivel, evento, dados);
  if (nivel === 'erro') {
    console.error(texto);
    return;
  }
  if (nivel === 'aviso') {
    console.warn(texto);
    return;
  }
  console.info(texto);
}

/**
 * Registra um erro pelo código e pelo tipo. A mensagem original só aparece em
 * desenvolvimento, porque em produção ela pode conter detalhe técnico do provedor.
 */
export function registrarErro(
  evento: string,
  codigo: string,
  erro: unknown,
  dados: Record<string, ValorTecnico> = {},
): void {
  registrar('erro', evento, {
    ...dados,
    codigo,
    tipo: erro instanceof Error ? erro.name : typeof erro,
    detalhe: process.env.NODE_ENV === 'development' && erro instanceof Error ? erro.message : undefined,
  });
}
