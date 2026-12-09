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
