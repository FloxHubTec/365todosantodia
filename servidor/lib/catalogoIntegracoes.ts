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

export interface CampoIntegracao {
  campo: string;
  rotulo: string;
  /** Variável de ambiente equivalente, quando o serviço já a usava. */
  variavelAmbiente?: string;
  obrigatorio?: boolean;
  ajuda?: string;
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
      { campo: 'api_key', rotulo: 'Chave de API', variavelAmbiente: 'ASAAS_API_KEY', obrigatorio: true, ajuda: 'Chave da conta principal do Asaas. Use a de Sandbox enquanto não houver ambiente aprovado.' },
      { campo: 'webhook_token', rotulo: 'Token do webhook', variavelAmbiente: 'ASAAS_WEBHOOK_TOKEN', ajuda: 'Token combinado no painel do Asaas para autenticar os avisos recebidos.' },
      { campo: 'base_url', rotulo: 'Endereço da API', variavelAmbiente: 'ASAAS_BASE_URL', ajuda: 'O padrão é o ambiente Sandbox do Asaas.' },
      { campo: 'wallet_id', rotulo: 'Carteira da FloxHub (wallet ID)', variavelAmbiente: 'ASAAS_WALLET_ID', ajuda: 'Carteira que recebe a parte fixa do split.' },
      { campo: 'cliente_teste', rotulo: 'CPF ou CNPJ de teste', variavelAmbiente: 'ASAAS_CLIENTE_TESTE', ajuda: 'Cliente do Sandbox usado nas cobranças de teste.' },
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
