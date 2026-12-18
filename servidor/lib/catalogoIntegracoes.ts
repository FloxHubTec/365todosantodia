/**
 * Catálogo das credenciais aceitas pelo cofre.
 *
 * É a lista oficial do servidor: a tela mostra os rótulos, mas só este catálogo
 * decide o que pode ser gravado. Cada campo aponta a variável de ambiente
 * equivalente, usada quando ainda não há valor no banco.
 *
 * O Supabase não entra aqui: a chave de serviço é o que dá acesso ao próprio
 * cofre e continua só em variável de ambiente do servidor.
 */

export type ServicoIntegracao =
  | 'asaas'
  | 'mercado_pago'
  | 'email'
  | 'whatsapp'
  | 'webhooks'
  | 'push'
  | 'monitoramento';

export interface OpcaoCampo {
  valor: string;
  rotulo: string;
}

export interface CampoIntegracao {
  campo: string;
  rotulo: string;
  /** Variável de ambiente equivalente, quando o serviço já a usava. */
  variavelAmbiente?: string;
  obrigatorio?: boolean;
  ajuda?: string;
  /** Quando presente, a tela mostra uma lista de escolha em vez de texto livre. */
  opcoes?: OpcaoCampo[];
  /** Valor não secreto: pode voltar para a tela (por exemplo, o ambiente da API). */
  publico?: boolean;
  /** Parte do segredo mostrada como dica: o início (padrão para chaves com prefixo) ou o fim. */
  dica?: 'inicio' | 'fim';
}

export interface DefinicaoIntegracao {
  chave: ServicoIntegracao;
  nome: string;
  finalidade: string;
  campos: CampoIntegracao[];
  /** Teste de conexão seguro, somente leitura, quando o provedor oferece. */
  teste: 'asaas' | 'resend' | 'meta' | null;
}

export const CATALOGO_INTEGRACOES: readonly DefinicaoIntegracao[] = [
  {
    chave: 'asaas',
    nome: 'Asaas',
    finalidade: 'Cobranças PIX e cartão, recorrência, split e saques.',
    teste: 'asaas',
    campos: [
      { campo: 'base_url', rotulo: 'Ambiente da API', variavelAmbiente: 'ASAAS_BASE_URL', publico: true, opcoes: [
        { valor: 'https://api-sandbox.asaas.com/v3', rotulo: 'Sandbox (testes)' },
        { valor: 'https://api.asaas.com/v3', rotulo: 'Produção' },
      ], ajuda: 'Sandbox e Produção têm contas e chaves próprias. Use a chave do mesmo ambiente: a de Sandbox não funciona em Produção.' },
      { campo: 'api_key', rotulo: 'Chave de API', variavelAmbiente: 'ASAAS_API_KEY', obrigatorio: true, dica: 'inicio', ajuda: 'Chave da conta principal do Asaas. O início ($aact_hmlg_ ou $aact_prod_) identifica o ambiente.' },
      { campo: 'webhook_token', rotulo: 'Token do webhook', variavelAmbiente: 'ASAAS_WEBHOOK_TOKEN', ajuda: 'Token combinado no painel do Asaas para autenticar os avisos recebidos.' },
      { campo: 'split_fixo_centavos', rotulo: 'Valor fixo do split (centavos)', variavelAmbiente: 'ASAAS_SPLIT_FIXO_CENTAVOS', ajuda: 'Valor inteiro em centavos. A regra oficial fica em Regras de split.' },
    ],
  },
  {
    chave: 'mercado_pago',
    nome: 'Mercado Pago',
    finalidade: 'Alternativa de provedor de pagamento em avaliação.',
    teste: null,
    campos: [
      { campo: 'access_token', rotulo: 'Token de acesso', variavelAmbiente: 'MERCADO_PAGO_ACCESS_TOKEN' },
      { campo: 'public_key', rotulo: 'Chave pública', variavelAmbiente: 'MERCADO_PAGO_PUBLIC_KEY' },
    ],
  },
  {
    chave: 'email',
    nome: 'E-mail',
    finalidade: 'Recuperação de senha, recibos e comunicações via Resend.',
    teste: 'resend',
    campos: [
      { campo: 'api_key', rotulo: 'Chave de API do Resend', variavelAmbiente: 'RESEND_API_KEY', obrigatorio: true },
      { campo: 'remetente', rotulo: 'Remetente', variavelAmbiente: 'EMAIL_FROM', obrigatorio: true, ajuda: 'No formato Nome <endereco@dominio.com.br>, com domínio autenticado.' },
    ],
  },
  {
    chave: 'whatsapp',
    nome: 'WhatsApp',
    finalidade: 'Avisos e relacionamento pelo número oficial da Meta.',
    teste: 'meta',
    campos: [
      { campo: 'access_token', rotulo: 'Token de acesso', variavelAmbiente: 'META_ACCESS_TOKEN', obrigatorio: true },
      { campo: 'phone_number_id', rotulo: 'Identificador do número', variavelAmbiente: 'META_PHONE_NUMBER_ID', obrigatorio: true },
      { campo: 'waba_id', rotulo: 'Identificador da conta comercial (WABA)', variavelAmbiente: 'META_WABA_ID', obrigatorio: true, ajuda: 'Conta do WhatsApp Business que reúne os modelos aprovados.' },
      { campo: 'app_secret', rotulo: 'Segredo do aplicativo', variavelAmbiente: 'META_APP_SECRET', ajuda: 'Usado para conferir a assinatura dos avisos do webhook.' },
      { campo: 'webhook_verify_token', rotulo: 'Token de verificação do webhook', variavelAmbiente: 'META_WEBHOOK_VERIFY_TOKEN' },
      { campo: 'api_version', rotulo: 'Versão da API', variavelAmbiente: 'META_API_VERSION', ajuda: 'Por exemplo v21.0.' },
    ],
  },
  {
    chave: 'webhooks',
    nome: 'Webhooks',
    finalidade: 'Assinatura e reprocessamento dos avisos recebidos.',
    teste: null,
    campos: [{ campo: 'segredo', rotulo: 'Segredo de assinatura', variavelAmbiente: 'WEBHOOKS_SEGREDO' }],
  },
  {
    chave: 'push',
    nome: 'Notificações push',
    finalidade: 'Avisos no aparelho com permissão da pessoa.',
    teste: null,
    campos: [
      { campo: 'chave_publica', rotulo: 'Chave pública', variavelAmbiente: 'PUSH_CHAVE_PUBLICA' },
      { campo: 'chave_privada', rotulo: 'Chave privada', variavelAmbiente: 'PUSH_CHAVE_PRIVADA' },
    ],
  },
  {
    chave: 'monitoramento',
    nome: 'Monitoramento',
    finalidade: 'Erros e desempenho medidos no servidor, sem dados pessoais.',
    teste: null,
    campos: [{ campo: 'dsn', rotulo: 'Endereço do serviço (DSN)', variavelAmbiente: 'MONITORAMENTO_DSN' }],
  },
];

export function servicoDoCatalogo(chave: string): DefinicaoIntegracao | null {
  return CATALOGO_INTEGRACOES.find((s) => s.chave === chave) ?? null;
}

export function campoDoCatalogo(servico: string, campo: string): CampoIntegracao | null {
  return servicoDoCatalogo(servico)?.campos.find((c) => c.campo === campo) ?? null;
}
