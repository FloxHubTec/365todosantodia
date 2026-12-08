/**
 * Sementes do split (PROMPT 13). Todos os dados cadastrais e bancários são fictícios: CNPJ com
 * dígitos inválidos, domínio `.invalid` e conta de demonstração. Nada aqui é dado real.
 */
import type { Beneficiario, ConfiguracaoGateway, Saque } from '@/types';
import { CAPACIDADES_GATEWAY } from '@/config/split';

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

export const gatewaySemente: ConfiguracaoGateway = {
  provedorEmAvaliacao: 'nao_definido',
  capacidades: Object.fromEntries(CAPACIDADES_GATEWAY.map((c) => [c.chave, { situacao: 'a_verificar', observacao: '' }])) as ConfiguracaoGateway['capacidades'],
  atualizadoEm: '2026-11-01T12:00:00.000Z',
  atualizadoPor: 'Operação FloxHub',
};
