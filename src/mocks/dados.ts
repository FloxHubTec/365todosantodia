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
  Funcao,
  Notificacao,
  Plano,
  SituacaoAssinatura,
  Usuario,
} from '@/types';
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
export const planos: Plano[] = [
  { id: IDS.planoMensal, nome: 'Mensal', meses: 1, precoCentavos: 12000, beneficios: ['Acesso completo ao aplicativo'], ativo: true, ilustrativo: true },
  { id: IDS.planoTrimestral, nome: 'Trimestral', meses: 3, precoCentavos: 30000, beneficios: ['Acesso completo ao aplicativo'], ativo: true, ilustrativo: true },
  { id: IDS.planoAnual, nome: 'Anual', meses: 12, precoCentavos: 144000, beneficios: ['Acesso completo ao aplicativo'], ativo: true, ilustrativo: true },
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
    reativadaEm: null,
  });
});

export const funcoes: Funcao[] = [
  {
    id: IDS.funcaoCoordenacao,
    nome: 'Coordenação 365',
    descricao: 'Visualiza os módulos delegados da Administração 365.',
    ativa: true,
    permissoes: [
      { modulo: 'dashboard', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'assinantes', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'crm', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'planos', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'conteudos', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'jornadas', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'editorial', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'suporte', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'financeiro', acao: 'visualizar', escopo: 'conta_365' },
      { modulo: 'relatorios', acao: 'visualizar', escopo: 'todos' },
    ],
  },
  {
    id: IDS.funcaoEditorial,
    nome: 'Editorial',
    descricao: 'Cria e publica conteúdos.',
    ativa: true,
    permissoes: [
      { modulo: 'conteudos', acao: 'criar', escopo: 'todos' },
      { modulo: 'conteudos', acao: 'publicar', escopo: 'todos' },
      { modulo: 'audios_diarios', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'categorias', acao: 'visualizar', escopo: 'todos' },
    ],
  },
  {
    id: IDS.funcaoFinanceiro,
    nome: 'Financeiro 365',
    descricao: 'Consulta a conta 365 e solicita saques próprios.',
    ativa: true,
    permissoes: [
      { modulo: 'financeiro', acao: 'visualizar', escopo: 'conta_365' },
      { modulo: 'saques', acao: 'visualizar', escopo: 'conta_365' },
      { modulo: 'saques', acao: 'criar', escopo: 'conta_365' },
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
