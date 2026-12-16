/**
 * Sementes do split (PROMPT 13). Todos os dados cadastrais e bancários são fictícios: CNPJ com
 * dígitos inválidos, domínio `.invalid` e conta de demonstração. Nada aqui é dado real.
 */
import type { Beneficiario, ConfiguracaoGateway, Saque } from '@/types';

const estruturas = (carteira: string): Beneficiario['estruturas'] => [
  { tipo: 'conta_principal', identificador: null, situacao: 'A empresa emissora das cobranças será definida depois da validação contratual e técnica.' },
  { tipo: 'subconta', identificador: null, situacao: 'Depende do suporte do provedor escolhido.' },
  { tipo: 'carteira', identificador: carteira, situacao: 'Carteira de demonstração, sem saldo real.' },
  { tipo: 'conta_beneficiaria', identificador: null, situacao: 'Cadastro no provedor na segunda fase.' },
  { tipo: 'conta_bancaria', identificador: 'final 0001', situacao: 'Conta fictícia, validada só na demonstração.' },
];

export const beneficiariosSemente: Beneficiario[] = [
  {
    id: 'floxhub',
    razaoSocial: 'FloxHub (razão social de demonstração)',
    nomeFantasia: 'FloxHub',
    cnpj: '00.000.000/0001-01',
    responsavelLegal: 'Responsável legal de demonstração',
    contatoEmail: 'financeiro.floxhub@exemplo.invalid',
    contatoTelefone: '81990000010',
    contaGateway: null,
    carteiraId: 'CARTEIRA-DEMO-FLOXHUB',
    statusCadastral: 'em_preparacao',
    contaDestino: { id: 'conta-demo-floxhub', descricao: 'Banco de demonstração · conta final 0001', titular: 'FloxHub (demonstração)', validada: true },
    chavePix: 'Chave aleatória de demonstração ···· 0001',
    administradoresFinanceiros: [],
    estruturas: estruturas('CARTEIRA-DEMO-FLOXHUB'),
    atualizadoEm: '2026-11-01T12:00:00.000Z',
    atualizadoPor: 'Operação FloxHub',
  },
  {
    id: 'casa365',
    razaoSocial: '365 Todo Santo Dia (razão social de demonstração)',
    nomeFantasia: '365 Todo Santo Dia',
    cnpj: '00.000.000/0001-02',
    responsavelLegal: 'Responsável legal de demonstração',
    contatoEmail: 'financeiro.365@exemplo.invalid',
    contatoTelefone: '81990000011',
    contaGateway: null,
    carteiraId: 'CARTEIRA-DEMO-365',
    statusCadastral: 'em_preparacao',
    contaDestino: { id: 'conta-demo-365', descricao: 'Banco de demonstração · conta final 0002', titular: '365 Todo Santo Dia (demonstração)', validada: true },
    chavePix: 'Chave aleatória de demonstração ···· 0002',
    administradoresFinanceiros: [],
    estruturas: estruturas('CARTEIRA-DEMO-365'),
    atualizadoEm: '2026-11-01T12:00:00.000Z',
    atualizadoPor: 'Operação FloxHub',
  },
];

const saque = (id: string, codigo: string, b: Saque['beneficiarioId'], valor: number, em: string, situacao: Saque['situacao'], texto: string): Saque => ({
  id,
  codigo,
  beneficiarioId: b,
  valorCentavos: valor,
  contaDestinoId: b === 'floxhub' ? 'conta-demo-floxhub' : 'conta-demo-365',
  contaDestinoDescricao: b === 'floxhub' ? 'Banco de demonstração · conta final 0001' : 'Banco de demonstração · conta final 0002',
  situacao,
  solicitadoEm: em,
  solicitadoPor: b === 'floxhub' ? 'Operação FloxHub' : 'Financeiro 365 (demonstração)',
  chaveIdempotencia: `semente-${id}`,
  concluidoEm: situacao === 'concluido' ? em.replace('T14', 'T18') : null,
  historico: [
    { em, situacao: 'em_processamento', texto: 'Saque solicitado na demonstração.' },
    ...(situacao === 'em_processamento' ? [] : [{ em: em.replace('T14', 'T18'), situacao, texto }]),
  ],
});

export const saquesSemente: Saque[] = [
  saque('saque-demo-1', 'SQ-0001', 'floxhub', 20000, '2026-11-25T14:00:00.000Z', 'concluido', 'Transferência simulada concluída. Nenhum valor foi movimentado.'),
  saque('saque-demo-2', 'SQ-0002', 'casa365', 30000, '2026-11-26T14:00:00.000Z', 'concluido', 'Transferência simulada concluída. Nenhum valor foi movimentado.'),
  saque('saque-demo-3', 'SQ-0003', 'casa365', 15000, '2026-12-01T14:00:00.000Z', 'recusado', 'Recusado na simulação: a conta de destino estava em revisão. O valor voltou para o saldo.'),
];

/**
 * Capacidades conferidas na documentação oficial do Asaas (docs.asaas.com) em 16/12/2026.
 * "verificado" = a documentação confirma o recurso; o que ainda falta conferir fica em
 * "a_verificar" com a pendência escrita, em vez de ser dado como certo.
 */
export const gatewaySemente: ConfiguracaoGateway = {
  provedorEmAvaliacao: 'nao_definido',
  capacidades: {
    split_valor_fixo: {
      situacao: 'verificado',
      observacao: 'Asaas: aceita fixedValue por cobrança e por parcela, além de totalFixedValue para o parcelamento inteiro (split em cobranças avulsas e em parcelamentos).',
    },
    recorrencia: {
      situacao: 'verificado',
      observacao: 'Asaas: o split da assinatura funciona como modelo e é aplicado a cada cobrança gerada pela recorrência; alterações valem só para as próximas.',
    },
    parcelamento: {
      situacao: 'verificado',
      observacao: 'Asaas: fixedValue ou percentualValue por parcela; o percentual incide sobre o netValue de cada parcela, não sobre o valor bruto.',
    },
    subcontas: {
      situacao: 'verificado',
      observacao: 'Asaas: permite subcontas, inclusive com Conta Escrow configurável por subconta (POST /v3/accounts/{id}/escrow).',
    },
    liquidacao: {
      situacao: 'a_verificar',
      observacao: 'Asaas: PAYMENT_RECEIVED indica valor disponível e PAYMENT_SPLIT_DONE confirma a liquidação do split. Prazos por forma de pagamento e parcela ainda precisam ser conferidos na conta.',
    },
    reembolsos: {
      situacao: 'a_verificar',
      observacao: 'Não confirmado nesta rodada: falta a regra de desconto de reembolso e estorno por beneficiária.',
    },
    responsabilidade_tarifas: {
      situacao: 'verificado',
      observacao: 'Asaas: o split percentual é calculado sobre o netValue, depois das tarifas; a subconta pode ser responsável pelas taxas na configuração da Conta Escrow (isFeePayer).',
    },
    webhooks: {
      situacao: 'verificado',
      observacao: 'Asaas: notifica, entre outros, PAYMENT_RECEIVED, PAYMENT_SPLIT_DONE, TRANSFER_* e eventos de antecipação. A lista está na seção do webhook desta tela.',
    },
    transferencias: {
      situacao: 'verificado',
      observacao: 'Asaas: eventos TRANSFER_CREATED, PENDING, DONE, FAILED e CANCELLED acompanham a transferência; transactionReceiptUrl traz o comprovante. Limites por conta ainda não confirmados.',
    },
    antecipacao: {
      situacao: 'verificado',
      observacao: 'Asaas: oferece antecipação de recebíveis, com tarifa informada na operação e eventos próprios para acompanhar o crédito.',
    },
    conciliacao: {
      situacao: 'a_verificar',
      observacao: 'Não confirmado nesta rodada: falta confirmar o extrato por beneficiária para conciliar o que foi distribuído.',
    },
  },
  atualizadoEm: '2026-12-16T12:00:00.000Z',
  atualizadoPor: 'Verificação na documentação do Asaas',
};
