/**
 * Leitura das variáveis de ambiente do servidor.
 *
 * Nenhum valor é escrito no código nem no repositório. Cada integração pede o que
 * precisa no momento em que é usada, e a falta de uma variável obrigatória gera uma
 * mensagem clara em vez de um erro obscuro.
 */

/** Falta de configuração. Nunca expõe o valor, só o nome da variável. */
export class ErroConfiguracao extends Error {
  constructor(nome: string) {
    super(
      `A variável de ambiente ${nome} não foi definida. Preencha servidor/.env.local a partir do .env.example.`,
    );
    this.name = 'ErroConfiguracao';
  }
}

function ler(nome: string): string | undefined {
  const valor = process.env[nome]?.trim();
  return valor ? valor : undefined;
}

/** Valor obrigatório: falha com mensagem clara quando falta. */
export function exigirVariavel(nome: string): string {
  const valor = ler(nome);
  if (!valor) throw new ErroConfiguracao(nome);
  return valor;
}

/** Valor opcional, com padrão quando informado. */
export function variavelOpcional(nome: string, padrao?: string): string | undefined {
  return ler(nome) ?? padrao;
}

export interface AmbienteSupabase {
  url: string;
  chaveServico: string;
}

/** Só no servidor. A chave de serviço nunca vai para o navegador. */
export function ambienteSupabase(): AmbienteSupabase {
  return {
    url: exigirVariavel('SUPABASE_URL'),
    chaveServico: exigirVariavel('SUPABASE_SERVICE_ROLE_KEY'),
  };
}

export interface AmbienteAsaas {
  baseUrl: string;
  chave: string;
  tokenWebhook: string;
}

/** Só no servidor. O navegador nunca fala com o Asaas. */
export function ambienteAsaas(): AmbienteAsaas {
  return {
    baseUrl: variavelOpcional('ASAAS_BASE_URL', 'https://api-sandbox.asaas.com/v3') ?? 'https://api-sandbox.asaas.com/v3',
    chave: exigirVariavel('ASAAS_API_KEY'),
    tokenWebhook: exigirVariavel('ASAAS_WEBHOOK_TOKEN'),
  };
}
