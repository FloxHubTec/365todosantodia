/**
 * Base única de dados fictícios da Fase 1. Nenhum dado pessoal real.
 * Identificadores fixos e relações consistentes entre os três ambientes.
 * Novos módulos acrescentam coleções aqui, nunca dados soltos em páginas.
 */
import type {
  Administrador,
  Assinante,
  Assinatura,
  Categoria,
  EventoAssinatura,
  Funcao,
  MetodoPagamento,
  Notificacao,
  Pagamento,
  Plano,
  SituacaoAssinatura,
  Usuario,
} from '@/types';
import { montarCondicoes } from '@/utils/comercial';
import { categoriasConteudo } from './conteudos';

/** Data de referência dos dados simulados, para que a demonstração não mude com o tempo. */
export const DATA_REFERENCIA = '2026-12-05T12:00:00.000Z';

export const IDS = {
  usuarioAssinanteDemo: '00000000-0000-4000-8000-000000000001',
  usuarioAdminDemo: '00000000-0000-4000-8000-000000000002',
  usuarioMasterDemo: '00000000-0000-4000-8000-000000000003',
  assinanteDemo: '10000000-0000-4000-8000-000000000001',
  administradorDemo: '20000000-0000-4000-8000-000000000002',
  administradorMaster: '20000000-0000-4000-8000-000000000003',
  planoMensal: '30000000-0000-4000-8000-000000000001',
  planoTrimestral: '30000000-0000-4000-8000-000000000003',
  planoAnual: '30000000-0000-4000-8000-000000000012',
  funcaoCoordenacao: 'funcao-coordenacao-365',
  funcaoEditorial: 'funcao-editorial',
  funcaoFinanceiro: 'funcao-financeiro-365',
} as const;

/** Planos ilustrativos (RN-11, exemplos demonstrativos). Não são preços comerciais. */
const BENEFICIOS = ['Áudio do dia e orações', 'Minha Espiritualidade e Minha Mente', 'Escola da Vida e Travessias', 'Meu Diário e Meu Planner'];
export const planos: Plano[] = [
  {
    id: IDS.planoMensal,
    nome: 'Mensal',
    descricao: 'Acesso por um mês. Você escolhe se quer renovação automática.',
    meses: 1,
    precoCentavos: 12000,
    beneficios: BENEFICIOS,
    ativo: true,
    ilustrativo: true,
    versao: 1,
    cobranca: 'recorrente',
    metodos: ['pix', 'cartao'],
    parcelasMaximas: 1,
    renovacao: 'Com a renovação automática ligada, a cobrança se repete a cada mês até você desligar. Desligada, o acesso termina no vencimento.',
  },
  {
    id: IDS.planoTrimestral,
    nome: 'Trimestral',
    descricao: 'Acesso por três meses, com pagamento único.',
    meses: 3,
    precoCentavos: 30000,
    beneficios: [...BENEFICIOS, 'Cursos da Escola da Vida deste plano'],
    ativo: true,
    ilustrativo: true,
    versao: 1,
    cobranca: 'unica',
    metodos: ['pix', 'cartao'],
    parcelasMaximas: 3,
    renovacao: 'Não renova sozinho. Perto do vencimento, você escolhe se quer renovar.',
  },
  {
    id: IDS.planoAnual,
    nome: 'Anual',
    descricao: 'Acesso por doze meses, com pagamento único à vista ou parcelado.',
    meses: 12,
    precoCentavos: 144000,
    beneficios: [...BENEFICIOS, 'Treinamentos e conteúdos exclusivos do plano anual'],
    ativo: true,
    ilustrativo: true,
    versao: 1,
    cobranca: 'unica',
    metodos: ['pix', 'cartao'],
    parcelasMaximas: 12,
    renovacao: 'Não renova sozinho. Perto do vencimento, você escolhe se quer renovar.',
  },
];

const PRIMEIROS = ['Maria', 'José', 'Ana', 'João', 'Francisca', 'Antônio', 'Luzia', 'Francisco', 'Rita', 'Paulo', 'Helena', 'Pedro', 'Teresa', 'Carlos', 'Aparecida', 'Sebastião', 'Lúcia', 'Raimundo', 'Cecília', 'Geraldo', 'Marta', 'Benedito', 'Inês', 'Joaquim'];
const SOBRENOMES = ['Souza', 'Oliveira', 'Santos', 'Lima', 'Ferreira', 'Costa', 'Ribeiro', 'Almeida', 'Carvalho', 'Gomes', 'Martins', 'Barbosa'];
const SITUACOES: SituacaoAssinatura[] = ['ativa', 'ativa', 'ativa', 'ativa', 'em_atraso', 'ativa', 'expirada', 'ativa', 'cancelada', 'ativa', 'pendente', 'ativa'];
const PLANOS_CICLO = [IDS.planoAnual, IDS.planoMensal, IDS.planoTrimestral, IDS.planoMensal];

/** Número público determinístico com 8 dígitos e primeiro dígito diferente de zero (RN-01.7). */
function numeroDemo(indice: number): `365-${string}` {
  const base = (indice * 48271 + 12345678) % 90000000;
  return `365-${String(base + 10000000)}`;
}

const uuid = (prefixo: string, n: number) => `${prefixo}-0000-4000-8000-${String(n).padStart(12, '0')}`;

function adicionarMeses(iso: string, meses: number): string {
  const d = new Date(iso);
  d.setUTCMonth(d.getUTCMonth() + meses);
  return d.toISOString();
}

function adicionarMinutos(iso: string, minutos: number): string {
  return new Date(new Date(iso).getTime() + minutos * 60_000).toISOString();
}

function adicionarDias(iso: string, dias: number): string {
  const d = new Date(iso);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString();
}

/**
 * Vencimento coerente com a situação na data de referência: ativa e pendente vencem no
 * futuro; em atraso, expirada e cancelada já venceram (RN-02.2). Evita indicador
 * contradizendo a lista.
 */
function diasAteVencimento(situacao: SituacaoAssinatura, meses: number, i: number): number {
  switch (situacao) {
    case 'ativa':
      return 5 + ((i * 13) % (meses * 30 - 5));
    case 'pendente':
      return meses * 30;
    case 'em_atraso':
      return -(3 + (i % 10));
    case 'expirada':
      return -(30 + (i % 40));
    case 'cancelada':
    case 'suspensa':
      return -(10 + (i % 20));
  }
}

const usuariosAssinantes: Usuario[] = [];
export const assinantes: Assinante[] = [];
export const assinaturas: Assinatura[] = [];

/** Item cíclico de uma lista não vazia. */
function item<T>(lista: readonly T[], i: number): T {
  const valor = lista[i % lista.length];
  if (valor === undefined) throw new Error('Lista de exemplo vazia.');
  return valor;
}

function plano(id: string): Plano {
  const p = planos.find((x) => x.id === id);
  if (!p) throw new Error('Plano de exemplo inexistente.');
  return p;
}

/** Cartão parcelado nos planos de pagamento único (PROMPT 12): mostra parcelas e recebimentos futuros. */
const CARTAO_PARCELADO = new Set([4, 12, 14]);
const metodoDe = (i: number): MetodoPagamento => (i % 2 === 0 && !CARTAO_PARCELADO.has(i) ? 'pix' : 'cartao');

/** Identificador determinístico dos pagamentos de semente: pessoa i, cobrança n. */
export const idPagamentoDemo = (i: number, n: number) => uuid('50000000', i * 10 + n);
const parcelasDe = (planoId: string, i: number) => (metodoDe(i) === 'cartao' ? plano(planoId).parcelasMaximas : 1);

/**
 * Pagamentos e histórico da assinatura (PROMPT 08, seção 44). Fictícios e coerentes com a
 * situação: pendente aguarda o PIX; renovações, reativação e cancelamento em alguns casos.
 */
export const pagamentos: Pagamento[] = [];
export const eventosAssinatura: EventoAssinatura[] = [];

function semearHistorico(i: number, assinanteId: string, planoId: string, situacao: SituacaoAssinatura, inicio: string, vencimento: string) {
  const p = plano(planoId);
  const pagar = (n: number, operacao: Pagamento['operacao'], em: string, situacaoPagamento: Pagamento['situacao'], metodo = metodoDe(i), extra: Partial<Pagamento> = {}) => {
    const parcelas = metodo === 'cartao' ? p.parcelasMaximas : 1;
    const id = idPagamentoDemo(i, n);
    pagamentos.push({
      id,
      codigo: `DEMO-${String(20000000 + i * 1103 + n * 97)}`,
      assinanteId,
      operacao,
      condicoes: montarCondicoes(p, metodo, parcelas, new Date(em)),
      metodo,
      parcelas,
      valorCentavos: p.precoCentavos,
      situacao: situacaoPagamento,
      criadoEm: em,
      atualizadoEm: em,
      confirmadoEm: situacaoPagamento === 'confirmado' ? em : null,
      expiraEm: metodo === 'pix' ? adicionarMinutos(em, 30) : null,
      chaveIdempotencia: `semente-${id}`,
      cartaoFinal: metodo === 'cartao' ? '0001' : null,
      motivoRecusa: null,
      reembolso: null,
      idExterno: null,
      origem: 'demonstracao',
      ...extra,
    });
    return id;
  };
  const evento = (n: number, tipo: EventoAssinatura['tipo'], em: string, pagamentoId: string | null, extra: Partial<EventoAssinatura> = {}) =>
    eventosAssinatura.push({ id: uuid('60000000', i * 10 + n), assinanteId, tipo, em, planoDe: null, planoPara: planoId, pagamentoId, ...extra });

  if (situacao === 'pendente') {
    pagar(1, 'contratacao', DATA_REFERENCIA, 'aguardando', 'pix');
    return;
  }
  if (i === 0) {
    // Maria: uma tentativa recusada no cartão e o PIX confirmado no mesmo dia.
    pagar(1, 'contratacao', adicionarMinutos(inicio, -10), 'recusado', 'cartao', { cartaoFinal: '0002', motivoRecusa: 'O banco não autorizou o pagamento.', vendaId: idPagamentoDemo(0, 2) });
    evento(2, 'contratacao', inicio, pagar(2, 'contratacao', inicio, 'confirmado', 'pix'));
    return;
  }
  if (i === 5) {
    const antes = adicionarMeses(inicio, -p.meses * 2);
    evento(1, 'contratacao', antes, pagar(1, 'contratacao', antes, 'confirmado'));
    evento(2, 'reativacao', inicio, pagar(2, 'reativacao', inicio, 'confirmado'));
    return;
  }
  if (i % 4 === 1) {
    const antes = adicionarMeses(inicio, -p.meses);
    evento(1, 'contratacao', antes, pagar(1, 'contratacao', antes, 'confirmado'));
    evento(2, 'renovacao', inicio, pagar(2, 'renovacao', inicio, 'confirmado'));
  } else {
    evento(1, 'contratacao', inicio, pagar(1, 'contratacao', inicio, 'confirmado'));
  }
  if (situacao === 'cancelada') evento(3, 'cancelamento', adicionarDias(vencimento, -15), null, { motivo: i % 2 === 0 ? 'Não estou usando o aplicativo' : null });
}

PRIMEIROS.forEach((primeiro, i) => {
  const ehDemo = i === 0;
  const usuarioId = ehDemo ? IDS.usuarioAssinanteDemo : uuid('01000000', i);
  const assinanteId = ehDemo ? IDS.assinanteDemo : uuid('11000000', i);
  const nome = ehDemo ? 'Maria Aparecida Souza' : `${primeiro} ${SOBRENOMES[i % SOBRENOMES.length]}`;
  const ingresso = adicionarMeses('2026-01-10T13:00:00.000Z', i % 11);
  const planoId = ehDemo ? IDS.planoAnual : item(PLANOS_CICLO, i);
  const meses = (planos.find((p) => p.id === planoId)?.meses ?? 1);
  const situacao: SituacaoAssinatura = ehDemo ? 'ativa' : item(SITUACOES, i);
  const vencimento = ehDemo ? '2027-12-05T13:00:00.000Z' : adicionarDias(DATA_REFERENCIA, diasAteVencimento(situacao, meses, i));
  const inicio = ehDemo ? '2026-12-05T13:00:00.000Z' : adicionarMeses(vencimento, -meses);
  const slug = nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '.');

  usuariosAssinantes.push({
    id: usuarioId,
    tipo: 'assinante',
    nome,
    email: `${slug}@exemplo.invalid`,
    telefone: `8199${String(1000000 + i * 7919).slice(0, 7)}`,
    situacao: 'ativo',
    fotoUrl: null,
    criadoEm: ingresso,
  });
  assinantes.push({ id: assinanteId, usuarioId, numeroPublico: numeroDemo(i), nome, fotoUrl: null, dataIngresso: ingresso });
  assinaturas.push({
    id: uuid('40000000', i),
    assinanteId,
    planoId,
    situacao,
    inicio,
    vencimento,
    recorrente: planoId === IDS.planoMensal,
    canceladaEm: situacao === 'cancelada' ? adicionarDias(vencimento, -15) : null,
    reativadaEm: i === 5 ? inicio : null,
    condicoes: montarCondicoes(plano(planoId), metodoDe(i), parcelasDe(planoId, i), new Date(inicio)),
  });
  semearHistorico(i, assinanteId, planoId, situacao, inicio, vencimento);
});

/**
 * Casos financeiros da demonstração (PROMPT 12). Mudam só cobranças de semente, como o retorno do
 * provedor mudaria: tentativa de PIX expirada e cancelada, cobrança estornada, pagamentos em
 * contestação e pedidos de reembolso. Os registros do provedor ficam em mocks/financeiro.ts.
 */
function pagamentoDemo(i: number, n: number): Pagamento {
  const p = pagamentos.find((x) => x.id === idPagamentoDemo(i, n));
  if (!p) throw new Error('Pagamento de exemplo inexistente.');
  return p;
}

function tentativa(i: number, n: number, base: Pagamento, em: string, situacao: Pagamento['situacao'], extra: Partial<Pagamento> = {}) {
  const id = idPagamentoDemo(i, n);
  pagamentos.push({ ...base, id, codigo: `DEMO-${String(20000000 + i * 1103 + n * 97)}`, criadoEm: em, atualizadoEm: em, confirmadoEm: null, expiraEm: base.metodo === 'pix' ? adicionarMinutos(em, 30) : null, chaveIdempotencia: `semente-${id}`, situacao, vendaId: base.vendaId ?? base.id, reembolso: null, ...extra });
}

// Ana: o primeiro PIX venceu sem pagamento; o segundo, no dia seguinte, foi pago (mesma venda).
tentativa(2, 5, pagamentoDemo(2, 1), adicionarDias(pagamentoDemo(2, 1).criadoEm, -1), 'expirado');
// João: o primeiro cartão foi aprovado e estornado pelo emissor no mesmo dia; pagou de novo no dia seguinte.
{
  const base = pagamentoDemo(3, 1);
  const em = adicionarDias(base.criadoEm, -1);
  tentativa(3, 7, base, em, 'estornado', { confirmadoEm: adicionarMinutos(em, 1), cartaoFinal: '0001' });
}
// Francisco e Carlos: pagamentos no cartão contestados pelo titular junto ao banco (chargeback).
pagamentoDemo(7, 1).situacao = 'contestacao';
pagamentoDemo(13, 2).situacao = 'contestacao';
// Sebastião: pedido de reembolso feito no app, aguardando a equipe.
pagamentoDemo(15, 1).reembolso = { solicitadaEm: '2026-12-02T14:20:00.000Z', motivo: 'Contratei por engano', situacao: 'em_analise', origem: 'assinante', valorSolicitadoCentavos: null };
// Raimundo: reembolso parcial aprovado pela equipe; nenhuma devolução real.
pagamentoDemo(17, 2).reembolso = {
  solicitadaEm: '2026-12-02T10:00:00.000Z',
  motivo: 'Fiquei sem acesso por alguns dias',
  situacao: 'aprovado',
  origem: 'assinante',
  valorSolicitadoCentavos: 6000,
  valorAprovadoCentavos: 6000,
  decididoEm: '2026-12-03T13:30:00.000Z',
  decididoPor: 'Operação FloxHub',
  justificativa: 'Devolução proporcional aos dias sem acesso, conforme registro técnico.',
};
// Cecília: tentativa de reativação por PIX cancelada pela equipe a pedido da pessoa.
{
  const base = pagamentoDemo(18, 1);
  tentativa(18, 5, base, adicionarDias(DATA_REFERENCIA, -3), 'cancelado', { operacao: 'reativacao', vendaId: idPagamentoDemo(18, 5) });
}

/**
 * Contas criadas sem contratação concluída (PROMPT 09, seção 42): entram na base de contas,
 * nunca nas assinaturas. Mostram a diferença entre conta cadastrada e assinante.
 */
['Débora Freitas', 'Otávio Rocha', 'Silvana Prado'].forEach((nome, j) => {
  const i = PRIMEIROS.length + j;
  const usuarioId = uuid('01000000', i);
  const ingresso = adicionarDias(DATA_REFERENCIA, -(2 + j * 9));
  const slug = nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '.');
  usuariosAssinantes.push({ id: usuarioId, tipo: 'assinante', nome, email: `${slug}@exemplo.invalid`, telefone: `8199${String(1000000 + i * 7919).slice(0, 7)}`, situacao: 'ativo', fotoUrl: null, criadoEm: ingresso });
  assinantes.push({ id: uuid('11000000', i), usuarioId, numeroPublico: numeroDemo(i), nome, fotoUrl: null, dataIngresso: ingresso });
});

export const funcoes: Funcao[] = [
  {
    id: IDS.funcaoCoordenacao,
    nome: 'Coordenação 365',
    descricao: 'Acompanha a operação, atende pedidos de ajuda e organiza o relacionamento: prepara automações e avisos, que só entram em funcionamento com aprovação. Não altera preços, acessos nem exporta dados.',
    ativa: true,
    permissoes: [
      { modulo: 'dashboard', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'assinantes', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'crm', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'planos', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'assinaturas', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'acessos', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'segmentos', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'segmentos', acao: 'criar', escopo: 'todos' },
      { modulo: 'segmentos', acao: 'editar', escopo: 'todos' },
      { modulo: 'observacoes', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'observacoes', acao: 'criar', escopo: 'todos' },
      { modulo: 'engajamento', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'conteudos', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'jornadas', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'editorial', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'distribuicao', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'automacoes', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'automacoes', acao: 'criar', escopo: 'todos' },
      { modulo: 'automacoes', acao: 'editar', escopo: 'todos' },
      { modulo: 'notificacoes', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'notificacoes', acao: 'criar', escopo: 'todos' },
      { modulo: 'marketing', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'suporte', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'suporte', acao: 'criar', escopo: 'todos' },
      { modulo: 'suporte', acao: 'editar', escopo: 'todos' },
      { modulo: 'suporte', acao: 'encaminhar', escopo: 'todos' },
      { modulo: 'financeiro', acao: 'visualizar', escopo: 'conta_365' },
      { modulo: 'vendas', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'transacoes', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'recebimentos', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'tarifas', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'reembolsos', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'cupons', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'distribuicao_financeira', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'relatorios', acao: 'visualizar', escopo: 'todos' },
    ],
  },
  {
    id: IDS.funcaoEditorial,
    nome: 'Editorial',
    descricao: 'Cadastra conteúdos, séries e perguntas do diário e publica ou programa o que foi aprovado. Não aprova, não arquiva, não exclui e não altera categorias, áreas do aplicativo nem textos institucionais.',
    ativa: true,
    permissoes: [
      { modulo: 'conteudos', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'conteudos', acao: 'criar', escopo: 'todos' },
      { modulo: 'conteudos', acao: 'editar', escopo: 'todos' },
      { modulo: 'conteudos', acao: 'agendar', escopo: 'todos' },
      { modulo: 'conteudos', acao: 'publicar', escopo: 'todos' },
      { modulo: 'conteudos', acao: 'despublicar', escopo: 'todos' },
      { modulo: 'conteudos', acao: 'previsualizar', escopo: 'todos' },
      { modulo: 'jornadas', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'jornadas', acao: 'criar', escopo: 'todos' },
      { modulo: 'jornadas', acao: 'editar', escopo: 'todos' },
      { modulo: 'jornadas', acao: 'agendar', escopo: 'todos' },
      { modulo: 'jornadas', acao: 'publicar', escopo: 'todos' },
      { modulo: 'jornadas', acao: 'previsualizar', escopo: 'todos' },
      { modulo: 'midias', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'midias', acao: 'criar', escopo: 'todos' },
      { modulo: 'autores', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'categorias', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'perguntas_diario', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'perguntas_diario', acao: 'criar', escopo: 'todos' },
      { modulo: 'perguntas_diario', acao: 'editar', escopo: 'todos' },
      { modulo: 'perguntas_diario', acao: 'agendar', escopo: 'todos' },
      { modulo: 'perguntas_diario', acao: 'publicar', escopo: 'todos' },
      { modulo: 'modelos_planner', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'audios_diarios', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'audios_diarios', acao: 'agendar', escopo: 'todos' },
      { modulo: 'areas_app', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'institucional', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'editorial', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'distribuicao', acao: 'visualizar', escopo: 'todos' },
    ],
  },
  {
    id: IDS.funcaoFinanceiro,
    nome: 'Financeiro 365',
    descricao: 'Acompanha vendas, recebimentos, reembolsos e conciliação, exporta relatórios e solicita saques próprios.',
    ativa: true,
    permissoes: [
      { modulo: 'financeiro', acao: 'visualizar', escopo: 'conta_365' },
      { modulo: 'financeiro', acao: 'exportar', escopo: 'conta_365' },
      { modulo: 'vendas', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'vendas', acao: 'exportar', escopo: 'todos' },
      { modulo: 'transacoes', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'transacoes', acao: 'exportar', escopo: 'todos' },
      { modulo: 'recebimentos', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'recebimentos', acao: 'exportar', escopo: 'todos' },
      { modulo: 'tarifas', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'reembolsos', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'reembolsos', acao: 'criar', escopo: 'todos' },
      { modulo: 'conciliacao', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'cupons', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'relatorios', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'relatorios', acao: 'exportar', escopo: 'todos' },
      { modulo: 'saques', acao: 'visualizar', escopo: 'conta_365' },
      { modulo: 'saques', acao: 'criar', escopo: 'conta_365' },
      { modulo: 'distribuicao_financeira', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'distribuicao_financeira', acao: 'exportar', escopo: 'todos' },
      { modulo: 'carteira', acao: 'visualizar', escopo: 'conta_365' },
      { modulo: 'carteira', acao: 'exportar', escopo: 'conta_365' },
    ],
  },
];

const usuariosEquipe: Usuario[] = [
  { id: IDS.usuarioAdminDemo, tipo: 'administrador', nome: 'Carla Mendes', email: 'carla.mendes@exemplo.invalid', telefone: '81990000002', situacao: 'ativo', fotoUrl: null, criadoEm: '2026-11-20T12:00:00.000Z' },
  { id: IDS.usuarioMasterDemo, tipo: 'master', nome: 'Operação FloxHub', email: 'operacao@exemplo.invalid', telefone: '81990000003', situacao: 'ativo', fotoUrl: null, criadoEm: '2026-11-01T12:00:00.000Z' },
];

export const usuarios: Usuario[] = [...usuariosAssinantes, ...usuariosEquipe];

export const administradores: Administrador[] = [
  {
    id: IDS.administradorDemo,
    usuarioId: IDS.usuarioAdminDemo,
    situacao: 'ativo',
    funcaoIds: [IDS.funcaoCoordenacao, IDS.funcaoEditorial],
    permissoesIndividuais: [
      { modulo: 'relatorios', acao: 'visualizar', escopo: 'todos', tipo: 'negacao', motivo: 'Demonstração de negação individual.' },
    ],
  },
  { id: IDS.administradorMaster, usuarioId: IDS.usuarioMasterDemo, situacao: 'ativo', funcaoIds: [], permissoesIndividuais: [] },
];

/** Categorias de conteúdo: fonte única em mocks/conteudos.ts. */
export const categorias: Categoria[] = categoriasConteudo;

export const notificacoes: Notificacao[] = [
  { id: 'not-1', usuarioId: IDS.usuarioAssinanteDemo, tipo: 'audio_diario', titulo: 'Sua pausa de hoje está disponível', corpo: 'Um áudio curto para começar o dia com calma.', destino: '/app/hoje', criadaEm: '2026-12-05T09:00:00.000Z', lidaEm: null },
  { id: 'not-2', usuarioId: IDS.usuarioAssinanteDemo, tipo: 'jornada', titulo: 'Nova Travessia disponível', corpo: 'Recomeços: 21 dias para olhar a vida com mais leveza.', destino: '/app/explorar', criadaEm: '2026-12-04T15:30:00.000Z', lidaEm: null },
  { id: 'not-4', usuarioId: IDS.usuarioAssinanteDemo, tipo: 'retiro', titulo: 'Retiro de Advento', corpo: 'Pequenas pausas para esperar o Natal com o coração atento.', destino: '/app/espiritualidade/retiros/retiro-de-advento', criadaEm: '2026-11-29T10:00:00.000Z', lidaEm: '2026-11-29T12:00:00.000Z' },
  { id: 'not-5', usuarioId: IDS.usuarioAssinanteDemo, tipo: 'reflexao', titulo: 'Nova reflexão em Minha Mente', corpo: 'Olhar para si com mais gentileza.', destino: '/app/conteudo/cont-mente-autoestima-1', criadaEm: '2026-12-03T18:00:00.000Z', lidaEm: null },
  { id: 'not-6', usuarioId: IDS.usuarioAssinanteDemo, tipo: 'lembrete', titulo: 'Oração da noite', corpo: 'Quando quiser, a oração da noite está pronta para você.', destino: '/app/espiritualidade/oracao/noite', criadaEm: '2026-12-02T22:00:00.000Z', lidaEm: '2026-12-03T07:00:00.000Z' },
  { id: 'not-7', usuarioId: IDS.usuarioAssinanteDemo, tipo: 'conteudo', titulo: 'Novos conteúdos em Preciso de uma Pausa', corpo: 'Reflexões curtas para os momentos de ansiedade.', destino: '/app/pausa/ansiedade', criadaEm: '2026-12-01T14:00:00.000Z', lidaEm: null },
  { id: 'not-3', usuarioId: IDS.usuarioAssinanteDemo, tipo: 'assinatura', titulo: 'Assinatura confirmada', corpo: 'Seu plano anual está ativo até 05/12/2027.', destino: '/app/perfil/assinatura', criadaEm: '2026-12-05T13:05:00.000Z', lidaEm: '2026-12-05T13:10:00.000Z' },
];
