/**
 * Integrações previstas (PROMPT 14, seção 23). Nenhuma está conectada na Fase 1: a situação é
 * sempre "não conectada" e nenhuma credencial é pedida ou guardada. Detalhes em
 * docs/INTEGRACOES_FUTURAS.md.
 */
export interface IntegracaoPrevista {
  chave: string;
  nome: string;
  finalidade: string;
  /** O que a Fase 1 usa no lugar. */
  hoje: string;
  /** O que falta decidir ou configurar antes de conectar. */
  requisitos: string;
  /** Tela onde a preparação continua, quando existe. */
  para: string | null;
}

export const INTEGRACOES: IntegracaoPrevista[] = [
  { chave: 'supabase', nome: 'Supabase', finalidade: 'Servidor, banco de dados, autenticação e armazenamento da segunda fase.', hoje: 'Dados fictícios guardados neste aparelho.', requisitos: 'Projeto, regras de acesso por linha (RLS), políticas de retenção e migração dos contratos de dados.', para: null },
  { chave: 'autenticacao', nome: 'Autenticação', finalidade: 'Entrada com e-mail e senha, recuperação e segundo fator do ADM Master.', hoje: 'Entrada simulada com a senha de demonstração.', requisitos: 'Provedor de autenticação, segundo fator para o ADM Master e sessões revogáveis.', para: '/master/configuracoes/seguranca' },
  { chave: 'banco', nome: 'Banco de dados', finalidade: 'Registros de assinantes, conteúdos, finanças e auditoria no servidor.', hoje: 'IndexedDB do navegador, só neste aparelho.', requisitos: 'Esquema, autorização no banco e auditoria protegida contra alteração.', para: null },
  { chave: 'armazenamento', nome: 'Armazenamento de arquivos', finalidade: 'Áudios, vídeos, e-books e imagens com links de validade curta.', hoje: 'Arquivos de amostra empacotados com o aplicativo.', requisitos: 'Buckets, limites de tamanho, varredura de arquivos e URLs assinadas.', para: '/admin/midias' },
  { chave: 'asaas', nome: 'Asaas', finalidade: 'Cobranças PIX e cartão, recorrência e split fixo por venda.', hoje: 'Provedor simulado, sem cobrança real.', requisitos: 'Contrato, conta principal, subcontas e verificação das capacidades de split.', para: '/master/integracoes/pagamentos' },
  { chave: 'mercado_pago', nome: 'Mercado Pago', finalidade: 'Alternativa de provedor de pagamento em avaliação.', hoje: 'Provedor simulado, sem cobrança real.', requisitos: 'Mesma verificação de capacidades feita para o Asaas.', para: '/master/integracoes/pagamentos' },
  { chave: 'whatsapp', nome: 'WhatsApp', finalidade: 'Avisos de vencimento, cobrança e relacionamento com consentimento.', hoje: 'Mensagens só simuladas na fila de automações.', requisitos: 'Número oficial, modelos aprovados pela Meta e consentimento registrado.', para: '/master/integracoes/comunicacao' },
  { chave: 'email', nome: 'E-mail', finalidade: 'Recuperação de senha, recibos e comunicações.', hoje: 'Nenhum e-mail é enviado.', requisitos: 'Provedor, domínio autenticado e remetente aprovado.', para: '/master/integracoes/comunicacao' },
  { chave: 'webhooks', nome: 'Webhooks', finalidade: 'Avisos do provedor de pagamento sobre confirmação, liquidação, estorno e contestação.', hoje: 'Situações mudadas pela simulação.', requisitos: 'Endereço no servidor, assinatura das mensagens e reprocessamento idempotente.', para: null },
  { chave: 'push', nome: 'Notificações push', finalidade: 'Lembretes e avisos no aparelho com permissão da pessoa.', hoje: 'Avisos só dentro do aplicativo.', requisitos: 'Serviço de envio, chaves do servidor e preferências por pessoa.', para: '/admin/notificacoes' },
  { chave: 'monitoramento', nome: 'Monitoramento', finalidade: 'Erros, desempenho e disponibilidade medidos no servidor.', hoje: 'Ocorrências registradas neste aparelho, sem métricas de infraestrutura.', requisitos: 'Serviço de observabilidade sem dados pessoais e alertas para a FloxHub.', para: '/master/infraestrutura' },
];

/**
 * Webhooks dos gateways de pagamento (C11): endereço que o provedor deve chamar
 * e eventos recomendados para marcar no painel dele.
 *
 * A rota do Asaas existe e é a que o servidor processa hoje. A do Mercado Pago é
 * só o endereço previsto enquanto o provedor está em avaliação.
 */
export interface EventoWebhook {
  codigo: string;
  nome: string;
}

export interface WebhookGateway {
  servico: string;
  /** Título próprio. Sem ele, "Webhook do gateway". */
  titulo?: string;
  caminho: string;
  /** Se a rota já existe no servidor. */
  ativo: boolean;
  observacao?: string;
  grupos: Array<{ titulo: string; eventos: EventoWebhook[] }>;
}

export const WEBHOOKS_GATEWAY: WebhookGateway[] = [
  {
    servico: 'asaas',
    caminho: '/api/webhooks/asaas',
    ativo: true,
    observacao: 'Use o token do webhook configurado nesta aba. O Asaas envia os avisos para este endereço e o servidor responde antes de processar.',
    grupos: [
      {
        titulo: 'Cobranças',
        eventos: [
          { codigo: 'PAYMENT_CREATED', nome: 'Cobrança criada' },
          { codigo: 'PAYMENT_CONFIRMED', nome: 'Pagamento confirmado' },
          { codigo: 'PAYMENT_RECEIVED', nome: 'Pagamento recebido' },
          { codigo: 'PAYMENT_OVERDUE', nome: 'Cobrança vencida' },
          { codigo: 'PAYMENT_DELETED', nome: 'Cobrança removida' },
          { codigo: 'PAYMENT_REFUNDED', nome: 'Pagamento estornado' },
          { codigo: 'PAYMENT_CHARGEBACK_REQUESTED', nome: 'Contestação solicitada' },
          { codigo: 'PAYMENT_SPLIT_DONE', nome: 'Split liquidado' },
        ],
      },
      {
        titulo: 'Assinaturas',
        eventos: [
          { codigo: 'SUBSCRIPTION_CREATED', nome: 'Assinatura criada' },
          { codigo: 'SUBSCRIPTION_CANCELED', nome: 'Assinatura cancelada' },
          { codigo: 'SUBSCRIPTION_SPLIT_DIVERGENCE_BLOCK', nome: 'Assinatura bloqueada por divergência do split' },
          { codigo: 'SUBSCRIPTION_SPLIT_DIVERGENCE_BLOCK_FINISHED', nome: 'Bloqueio por divergência encerrado' },
        ],
      },
      {
        titulo: 'Transferências',
        eventos: [
          { codigo: 'TRANSFER_PENDING', nome: 'Transferência pendente' },
          { codigo: 'TRANSFER_DONE', nome: 'Transferência concluída' },
          { codigo: 'TRANSFER_FAILED', nome: 'Transferência falhou' },
          { codigo: 'TRANSFER_CANCELLED', nome: 'Transferência cancelada' },
        ],
      },
    ],
  },
  {
    servico: 'mercado_pago',
    caminho: '/api/webhooks/mercado-pago',
    ativo: false,
    observacao: 'Rota prevista, ainda não publicada. O Mercado Pago segue em avaliação, sem contrato aprovado. A lista abaixo é preliminar e será confirmada no painel do provedor.',
    grupos: [
      {
        titulo: 'Tópicos preliminares',
        eventos: [
          { codigo: 'payment', nome: 'Pagamentos' },
          { codigo: 'subscription', nome: 'Assinaturas' },
          { codigo: 'invoice', nome: 'Cobranças das assinaturas' },
        ],
      },
    ],
  },
];

/**
 * Webhook do WhatsApp (C13): endereço que a Meta deve chamar e campos recomendados
 * para assinar no aplicativo. A verificação usa o token do cofre e cada aviso é
 * assinado com o segredo do aplicativo.
 */
export const WEBHOOKS_COMUNICACAO: WebhookGateway[] = [
  {
    servico: 'whatsapp',
    titulo: 'Webhook do WhatsApp',
    caminho: '/api/webhooks/whatsapp',
    ativo: true,
    observacao: 'No aplicativo da Meta, use este endereço e o token de verificação guardado no cofre. Os avisos chegam assinados com o segredo do aplicativo.',
    grupos: [
      {
        titulo: 'Mensagens',
        eventos: [
          { codigo: 'messages', nome: 'Mensagens recebidas e situação de entrega' },
        ],
      },
      {
        titulo: 'Modelos',
        eventos: [
          { codigo: 'message_template_status_update', nome: 'Modelo aprovado, recusado ou pausado' },
          { codigo: 'message_template_quality_update', nome: 'Qualidade do modelo mudou' },
        ],
      },
      {
        titulo: 'Conta e número',
        eventos: [
          { codigo: 'account_update', nome: 'Mudanças na conta comercial' },
          { codigo: 'phone_number_quality_update', nome: 'Qualidade do número mudou' },
        ],
      },
    ],
  },
];

/** Canais de comunicação (C13): situação e configuração prevista. */
export const CANAIS_PREVISTOS = [
  {
    chave: 'whatsapp',
    nome: 'WhatsApp',
    situacao: 'Não conectado. As automações só simulam o envio.',
    previsto: ['Número oficial da empresa emissora', 'Modelos de mensagem aprovados pela Meta antes do uso', 'Consentimento registrado por pessoa e janela de envio', 'Descadastro em toda mensagem'],
  },
  {
    chave: 'email',
    nome: 'E-mail',
    situacao: 'Não conectado. Nenhum e-mail sai do aplicativo.',
    previsto: ['Provedor de envio', 'Domínio 365todosantodia.com.br autenticado', 'Remetente e endereço de resposta aprovados', 'Descadastro e registro de entrega'],
  },
] as const;
