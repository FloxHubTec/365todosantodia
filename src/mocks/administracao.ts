/**
 * Dados fictícios da Administração 365 (PROMPT 09, seção 42): último acesso conhecido,
 * consentimento de comunicações, chamados de suporte, etiquetas, observações, segmentos e
 * engajamento autorizado. Identificadores estáveis, poucos registros e nenhum dado real.
 * Nada aqui contém diário, humor, gratidão, metas, tarefas ou anotações.
 */
import type {
  AtribuicaoEtiqueta,
  Chamado,
  CategoriaChamado,
  Etiqueta,
  InteracaoChamado,
  ObservacaoAdministrativa,
  ParticipacaoJornada,
  ProgressoConteudo,
  Segmento,
  StatusChamado,
} from '@/types';
import { conteudos, jornadas } from './conteudos';
import { assinantes, assinaturas, DATA_REFERENCIA, IDS } from './dados';

const DIA_MS = 86_400_000;
const antes = (dias: number, horas = 0) => new Date(new Date(DATA_REFERENCIA).getTime() - dias * DIA_MS - horas * 3_600_000).toISOString();

/** Pessoas da base, exceto Maria, cujos registros reais ficam no aparelho. */
const semMaria = assinantes.filter((a) => a.id !== IDS.assinanteDemo);
const assinante = (i: number) => {
  const a = semMaria[i % semMaria.length];
  if (!a) throw new Error('Base de exemplo vazia.');
  return a;
};

/**
 * Último acesso conhecido (seção 26). Valores variados: recente, no mês, antigo e nunca. Na
 * Fase 1 o aparelho também registra o acesso das contas que entram nele.
 */
export const ultimosAcessos: Record<string, string | null> = Object.fromEntries(
  assinantes.map((a, i) => {
    if (a.id === IDS.assinanteDemo) return [a.id, antes(0, 2)];
    if (i % 7 === 6) return [a.id, null];
    const dias = [1, 3, 5, 12, 20, 45, 2, 9, 33, 0][i % 10] ?? 1;
    return [a.id, antes(dias, i % 5)];
  }),
);

/** Aceite de comunicações institucionais dado no cadastro (seção 13, preferências autorizadas). */
export const aceitesComunicacao: Record<string, boolean> = Object.fromEntries(assinantes.map((a, i) => [a.id, i % 4 !== 3]));

/* Chamados (seções 28 a 30) */

const EQUIPE = { id: IDS.usuarioAdminDemo, nome: 'Carla Mendes' };
const FLOXHUB = { id: IDS.usuarioMasterDemo, nome: 'Operação FloxHub' };

interface SementeChamado {
  n: number;
  pessoa: number;
  assunto: string;
  descricao: string;
  categoria: CategoriaChamado;
  prioridade: Chamado['prioridade'];
  abertoHa: number;
  passos: Array<{ horas: number; tipo: InteracaoChamado['tipo']; papel: InteracaoChamado['autor']['papel']; texto?: string; para?: StatusChamado; publica?: boolean }>;
}

const SEMENTES: SementeChamado[] = [
  {
    n: 101, pessoa: 0, assunto: 'O áudio para no meio', descricao: 'O áudio do dia para depois de alguns minutos e não volta.', categoria: 'audio', prioridade: 'normal', abertoHa: 1,
    passos: [],
  },
  {
    n: 102, pessoa: 2, assunto: 'Não consigo entrar', descricao: 'Digito a senha e aparece que não confere.', categoria: 'login', prioridade: 'alta', abertoHa: 2,
    passos: [
      { horas: 2, tipo: 'atribuicao', papel: 'equipe_365' },
      { horas: 3, tipo: 'status', papel: 'equipe_365', para: 'em_atendimento' },
      { horas: 4, tipo: 'mensagem', papel: 'equipe_365', texto: 'Olá. Vamos ajudar. Você já tentou recuperar a senha pelo link "Esqueci minha senha"?', publica: true },
      { horas: 5, tipo: 'status', papel: 'equipe_365', para: 'aguardando_informacoes' },
    ],
  },
  {
    n: 103, pessoa: 4, assunto: 'Download não termina', descricao: 'O download do e-book fica parado em 40%.', categoria: 'downloads', prioridade: 'normal', abertoHa: 4,
    passos: [
      { horas: 1, tipo: 'atribuicao', papel: 'equipe_365' },
      { horas: 2, tipo: 'status', papel: 'equipe_365', para: 'em_atendimento' },
      { horas: 6, tipo: 'encaminhamento', papel: 'equipe_365', texto: 'Falha repetida no download, com internet estável. Precisa de investigação técnica.', para: 'encaminhado_floxhub' },
      { horas: 20, tipo: 'status', papel: 'floxhub', para: 'em_analise_tecnica' },
    ],
  },
  {
    n: 104, pessoa: 6, assunto: 'Cobrança aparece duas vezes', descricao: 'Vi duas tentativas de pagamento no meu histórico.', categoria: 'pagamento', prioridade: 'alta', abertoHa: 9,
    passos: [
      { horas: 1, tipo: 'atribuicao', papel: 'equipe_365' },
      { horas: 1, tipo: 'status', papel: 'equipe_365', para: 'em_atendimento' },
      { horas: 3, tipo: 'mensagem', papel: 'equipe_365', texto: 'A primeira tentativa foi recusada pelo banco e não houve cobrança. A segunda foi confirmada.', publica: true },
      { horas: 26, tipo: 'status', papel: 'equipe_365', para: 'resolvido' },
    ],
  },
  {
    n: 105, pessoa: 8, assunto: 'Letra pequena demais', descricao: 'Queria aumentar o tamanho das letras.', categoria: 'acessibilidade', prioridade: 'baixa', abertoHa: 15,
    passos: [
      { horas: 2, tipo: 'mensagem', papel: 'equipe_365', texto: 'Em Perfil, toque em "Ajustar visualização" e escolha o tamanho do texto.', publica: true },
      { horas: 2, tipo: 'status', papel: 'equipe_365', para: 'resolvido' },
      { horas: 50, tipo: 'status', papel: 'equipe_365', para: 'encerrado' },
    ],
  },
  {
    n: 106, pessoa: 10, assunto: 'Instalar no celular', descricao: 'Não encontro a opção de instalar o aplicativo.', categoria: 'instalacao', prioridade: 'normal', abertoHa: 20,
    passos: [
      { horas: 1, tipo: 'status', papel: 'equipe_365', para: 'em_atendimento' },
      { horas: 5, tipo: 'status', papel: 'equipe_365', para: 'resolvido' },
      { horas: 70, tipo: 'status', papel: 'assinante', para: 'reaberto', texto: 'No meu celular a opção ainda não aparece.' },
    ],
  },
  {
    n: 107, pessoa: 12, assunto: 'Vídeo sem legenda', descricao: 'A aula aparece sem a legenda.', categoria: 'video', prioridade: 'normal', abertoHa: 40,
    passos: [
      { horas: 1, tipo: 'encaminhamento', papel: 'equipe_365', texto: 'Legenda não carrega na aula. Encaminhado para verificação técnica.', para: 'encaminhado_floxhub' },
      { horas: 30, tipo: 'status', papel: 'floxhub', para: 'em_analise_tecnica' },
      { horas: 52, tipo: 'mensagem', papel: 'floxhub', texto: 'O arquivo de legenda foi corrigido. Pode abrir a aula de novo.', publica: true },
      { horas: 52, tipo: 'status', papel: 'floxhub', para: 'resolvido' },
    ],
  },
  {
    n: 108, pessoa: 14, assunto: 'Onde fica o planner', descricao: 'Não achei onde anotar as tarefas da semana.', categoria: 'planner', prioridade: 'baixa', abertoHa: 0,
    passos: [],
  },
];

function montarChamado(s: SementeChamado): Chamado {
  const pessoa = assinante(s.pessoa);
  const abertoEm = antes(s.abertoHa, 3);
  const em = (horas: number) => new Date(new Date(abertoEm).getTime() + horas * 3_600_000).toISOString();
  const historico: InteracaoChamado[] = [
    { id: `int-${s.n}-0`, em: abertoEm, tipo: 'abertura', autor: { papel: 'assinante', id: pessoa.id, nome: pessoa.nome }, texto: s.descricao, statusPara: 'aberto', publica: true },
  ];
  let status: StatusChamado = 'aberto';
  let responsavel: Chamado['responsavel'] = null;
  let nivel: Chamado['nivel'] = 'primeiro_nivel';
  let resolvidoEm: string | null = null;
  let encerradoEm: string | null = null;
  s.passos.forEach((p, k) => {
    const autor = p.papel === 'floxhub' ? { papel: p.papel, ...FLOXHUB } : p.papel === 'assinante' ? { papel: p.papel, id: pessoa.id, nome: pessoa.nome } : { papel: p.papel, ...EQUIPE };
    const quando = em(p.horas);
    if (p.tipo === 'atribuicao') responsavel = EQUIPE;
    if (p.tipo === 'encaminhamento') nivel = 'floxhub';
    const statusDe = status;
    if (p.para) status = p.para;
    if (status === 'resolvido' && p.para) resolvidoEm = quando;
    if (status === 'encerrado' && p.para) encerradoEm = quando;
    if (status === 'reaberto') resolvidoEm = null;
    historico.push({
      id: `int-${s.n}-${k + 1}`,
      em: quando,
      tipo: p.tipo,
      autor,
      texto: p.texto ?? (p.tipo === 'atribuicao' ? `Responsável: ${EQUIPE.nome}` : null),
      ...(p.para ? { statusDe, statusPara: p.para } : {}),
      publica: p.publica ?? (p.tipo === 'status' || p.tipo === 'encaminhamento'),
    });
  });
  const ultimo = historico.at(-1)?.em ?? abertoEm;
  return {
    id: `chamado-${s.n}`,
    numero: `CH-${String(s.n).padStart(6, '0')}`,
    assinanteId: pessoa.id,
    assunto: s.assunto,
    descricao: s.descricao,
    categoria: s.categoria,
    canal: s.n % 3 === 0 ? 'equipe' : 'aplicativo',
    prioridade: s.prioridade,
    status,
    nivel,
    responsavel,
    abertoEm,
    atualizadoEm: ultimo,
    resolvidoEm,
    encerradoEm,
    historico,
    contextoTecnico: s.n % 3 === 0 ? null : { versaoAplicativo: '0.8.0', navegador: s.n % 2 ? 'Chrome 131' : 'Safari 18', dispositivo: s.n % 2 ? 'celular' : 'tablet', online: true, armazenamento: 'disponivel', reportadoEm: abertoEm },
    moduloAfetado: null,
    abertoPor: s.n % 3 === 0 ? { id: EQUIPE.id, nome: EQUIPE.nome } : null,
  };
}

export const chamadosSemente: Chamado[] = SEMENTES.map(montarChamado);

/* Etiquetas, observações e segmentos (seções 16 e 17) */

export const etiquetasSemente: Etiqueta[] = [
  { id: 'etq-contato-email', nome: 'Prefere contato por e-mail', descricao: 'Pediu para receber retornos da equipe por e-mail.', criadaEm: antes(60), criadaPor: EQUIPE, ativa: true },
  { id: 'etq-indicacao', nome: 'Chegou por indicação', descricao: 'Informou que conheceu o 365 por indicação de outro assinante.', criadaEm: antes(60), criadaPor: EQUIPE, ativa: true },
];

export const atribuicoesSemente: AtribuicaoEtiqueta[] = [
  { assinanteId: assinante(1).id, etiquetaId: 'etq-contato-email', em: antes(20), por: EQUIPE },
  { assinanteId: assinante(4).id, etiquetaId: 'etq-indicacao', em: antes(30), por: EQUIPE },
  { assinanteId: assinante(7).id, etiquetaId: 'etq-indicacao', em: antes(12), por: EQUIPE },
];

export const observacoesSemente: ObservacaoAdministrativa[] = [
  {
    id: 'obs-1',
    assinanteId: assinante(1).id,
    texto: 'Pediu confirmação da data de vencimento por e-mail. Confirmado no atendimento.',
    categoria: 'assinatura',
    visibilidade: 'equipe',
    autor: EQUIPE,
    criadaEm: antes(18),
    alteradaEm: antes(18),
    versoes: [],
  },
];

export const segmentosSemente: Segmento[] = [
  {
    id: 'seg-vencem-30',
    nome: 'Vencem nos próximos 30 dias',
    descricao: 'Assinaturas ativas com vencimento nos próximos 30 dias. Base para a campanha de renovação do PROMPT 11.',
    tipo: 'dinamico',
    criterios: { venceEmDias: 30 },
    membros: [],
    criadoEm: antes(30),
    criadoPor: EQUIPE,
    atualizadoEm: antes(30),
  },
];

/* Engajamento autorizado (seção 26): só início, retomada e conclusão de conteúdos e jornadas */

const audios = conteudos.filter((c) => c.tipoMidia === 'audio' && !c.somenteEmColecao);
const outros = conteudos.filter((c) => (c.tipoMidia === 'video' || c.tipoMidia === 'texto') && !c.somenteEmColecao);
const colecoes = jornadas.filter((j) => j.tipo === 'serie' || j.tipo === 'travessia');
/** Só quem tem ou já teve assinatura usa conteúdos. */
const comAssinatura = new Set(assinaturas.map((s) => s.assinanteId));
const usuariosDeConteudo = semMaria.filter((a) => comAssinatura.has(a.id));

/** Níveis variados: sem uso, pouco uso e uso frequente. */
function progressoDe(i: number): ProgressoConteudo[] {
  const nivel = i % 4;
  if (nivel === 3) return [];
  const quantidade = nivel === 0 ? 8 : nivel === 1 ? 3 : 5;
  return Array.from({ length: quantidade }, (_, k) => {
    const lista = k % 3 === 2 ? outros : audios;
    const c = lista[(i * 3 + k) % lista.length];
    if (!c) return null;
    const dias = (k * 11 + i) % 75;
    const em = antes(dias, k);
    const concluido = (k + i) % 3 !== 0;
    const duracao = 300;
    return { conteudoId: c.id, posicaoSegundos: concluido ? duracao : 90, duracaoSegundos: duracao, iniciadoEm: em, atualizadoEm: em, concluidoEm: concluido ? em : null };
  }).filter((p): p is ProgressoConteudo => p !== null);
}

function participacoesDe(i: number): ParticipacaoJornada[] {
  if (i % 3 !== 0) return [];
  const j = colecoes[i % colecoes.length];
  if (!j) return [];
  const iniciadaEm = antes((i * 7) % 60);
  const concluida = i % 6 === 0;
  const etapasConcluidas = Object.fromEntries(j.etapas.slice(0, concluida ? j.etapas.length : 1).map((e) => [e.id, iniciadaEm]));
  return [{ jornadaId: j.id, iniciadaEm, atualizadoEm: iniciadaEm, ultimaEtapaId: null, etapasConcluidas, concluidaEm: concluida ? iniciadaEm : null }];
}

export const progressoSemente: Record<string, ProgressoConteudo[]> = Object.fromEntries(usuariosDeConteudo.map((a, i) => [a.id, progressoDe(i)]));
export const participacoesSemente: Record<string, ParticipacaoJornada[]> = Object.fromEntries(usuariosDeConteudo.map((a, i) => [a.id, participacoesDe(i)]));
