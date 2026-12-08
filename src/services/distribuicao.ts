/**
 * Motor de distribuição (RN-04 e RN-16; PROMPT 11, seções 2 a 10 e 22). A tela Hoje, o
 * processamento diário, a Central de distribuição e o simulador usam a mesma decisão
 * (`utils/distribuicao.ts`) e os mesmos registros. Fase 1: simulado no aparelho; Fase 2: servidor.
 */
import { repositorios } from '@/adapters';
import type { BaseAdministrativa, ConfiguracaoDistribuicao, Conteudo, DataCivil, Distribuicao, ExecucaoDistribuicao, Id, ModoDistribuicao, OrdemReutilizacao, RegraDistribuicao, RegistroCRM } from '@/types';
import { ErroAcesso, ErroEditorial } from '@/types/erros';
import { avaliarAcesso } from '@/utils/acesso';
import { ACESSO_INSTITUCIONAL } from '@/utils/acessoInstitucional';
import { gerarCsvTabela, type ColunaCsv } from '@/utils/csv';
import { filtrarRegistros } from '@/utils/crm';
import { somarDias } from '@/utils/datas';
import {
  avaliarConteudos,
  chaveDistribuicao,
  decidirComExplicacao,
  mediana,
  reservaInedita,
  ROTULO_REGRA,
  ROTULO_SITUACAO_DISTRIBUICAO,
  situacaoDaDistribuicao,
  type SituacaoDistribuicao,
} from '@/utils/distribuicao';
import { dataCivil, formatarDataHora } from '@/utils/formatacao';
import { normalizar } from '@/utils/texto';
import { formatarDataCivil } from '@/utils/periodos';
import { carregarBaseAdministrativa, exigir, registrarOperacao, type Operador } from './gestao';

/* Assinante (tela Hoje) */

export const obterAudioDoDia = (assinanteId: string, data: DataCivil) => repositorios.distribuicao.obterAudioDoDia(assinanteId, data);
export const listarHistoricoDistribuicao = (assinanteId: string) => repositorios.distribuicao.listarHistorico(assinanteId);

/* Base comum da administração */

const ESPACO = 'audio_do_dia' as const;
/** Meio-dia em Recife: evita que o fuso troque o dia ao avaliar o acesso numa data civil. */
const instante = (data: DataCivil) => new Date(`${data}T12:00:00-03:00`);
/** Limite de dias por consulta: o cálculo de pendentes percorre cada dia do período. */
export const MAXIMO_DIAS_PERIODO = 62;

export function elegiveisNaData(base: BaseAdministrativa, data: DataCivil): RegistroCRM[] {
  return base.registros.filter((r) => avaliarAcesso(r.assinatura, instante(data)).acessoConteudo);
}

function diasDoPeriodo(de: DataCivil, ate: DataCivil): DataCivil[] {
  const dias: DataCivil[] = [];
  for (let d = de; d <= ate && dias.length < MAXIMO_DIAS_PERIODO; d = somarDias(d, 1)) dias.push(d);
  return dias;
}

async function carregar() {
  const [crm, todas, acervo, calendario, configuracao, editorial, execucoes] = await Promise.all([
    carregarBaseAdministrativa(),
    repositorios.distribuicao.listarTodas(),
    repositorios.distribuicao.listarAcervo(),
    repositorios.distribuicao.listarCalendario(),
    repositorios.distribuicao.obterConfiguracao(),
    repositorios.editorial.obterBase(),
    repositorios.distribuicao.listarExecucoes(),
  ]);
  // Títulos de tudo o que já foi entregue, inclusive o que saiu do ar depois.
  const conteudos = new Map<Id, Conteudo>(editorial.conteudos.map((c) => [c.id, c]));
  for (const c of acervo) conteudos.set(c.id, c);
  const categorias = new Map(editorial.categorias.map((c) => [c.id, c]));
  const doAudio = acervo.filter((c) => c.espacos.includes(ESPACO));
  return { crm, todas, acervo: doAudio, calendario, configuracao, editorial, execucoes, conteudos, categorias };
}
type Carga = Awaited<ReturnType<typeof carregar>>;

const historicoAntesDe = (todas: Distribuicao[], assinanteId: Id, data: DataCivil) => todas.filter((d) => d.assinanteId === assinanteId && d.data < data);
const historicoDe = (todas: Distribuicao[], assinanteId: Id) => todas.filter((d) => d.assinanteId === assinanteId);

/* Histórico de distribuição (B31) */

export type SituacaoLinha = SituacaoDistribuicao | 'pendente';

export interface FiltroDistribuicao {
  de: DataCivil;
  ate: DataCivil;
  conteudoId?: Id | null;
  categoriaId?: Id | null;
  planoId?: Id | null;
  busca?: string;
  situacao?: SituacaoLinha | null;
  /** Só o que chegou à pessoa: realizadas e interrompidas (indicador Assinantes atendidos). */
  entregues?: boolean;
  regra?: RegraDistribuicao | null;
}

export interface LinhaDistribuicao {
  id: string;
  data: DataCivil;
  assinanteId: Id;
  nome: string;
  numero: string;
  planoId: Id | null;
  plano: string;
  conteudoId: Id | null;
  conteudo: string | null;
  categoriaId: Id | null;
  categoria: string | null;
  regra: RegraDistribuicao | null;
  situacao: SituacaoLinha;
  origem: Distribuicao['origem'] | null;
  criadaEm: string | null;
}

function linhas(c: Carga, de: DataCivil, ate: DataCivil): LinhaDistribuicao[] {
  const porPessoa = new Map(c.crm.registros.map((r) => [r.assinante.id, r]));
  const registradas = new Set<string>();
  const resultado: LinhaDistribuicao[] = [];
  const pessoa = (r: RegistroCRM | undefined, id: Id) => ({ assinanteId: id, nome: r?.assinante.nome ?? 'Conta fora da base', numero: r?.assinante.numeroPublico ?? '', planoId: r?.plano?.id ?? null, plano: r?.plano?.nome ?? 'Sem plano' });
  for (const d of c.todas) {
    if (d.espaco !== ESPACO || d.data < de || d.data > ate) continue;
    registradas.add(chaveDistribuicao(d.assinanteId, d.data, d.espaco));
    const conteudo = d.conteudoId ? c.conteudos.get(d.conteudoId) : undefined;
    resultado.push({
      id: chaveDistribuicao(d.assinanteId, d.data, d.espaco),
      data: d.data,
      ...pessoa(porPessoa.get(d.assinanteId), d.assinanteId),
      conteudoId: d.conteudoId,
      conteudo: d.conteudoId ? (conteudo?.titulo ?? 'Conteúdo removido') : null,
      categoriaId: conteudo?.categoriaId ?? null,
      categoria: conteudo ? (c.categorias.get(conteudo.categoriaId)?.nome ?? null) : null,
      regra: d.regra,
      situacao: situacaoDaDistribuicao(d, c.conteudos),
      origem: d.origem ?? null,
      criadaEm: d.criadaEm,
    });
  }
  // Pendentes: quem tem acesso na data e ainda não tem registro (seção 8).
  for (const dia of diasDoPeriodo(de, ate)) {
    for (const r of elegiveisNaData(c.crm, dia)) {
      const id = chaveDistribuicao(r.assinante.id, dia, ESPACO);
      if (registradas.has(id)) continue;
      resultado.push({ id, data: dia, ...pessoa(r, r.assinante.id), conteudoId: null, conteudo: null, categoriaId: null, categoria: null, regra: null, situacao: 'pendente', origem: null, criadaEm: null });
    }
  }
  return resultado.sort((a, b) => b.data.localeCompare(a.data) || a.nome.localeCompare(b.nome, 'pt-BR'));
}

function validarPeriodo(de: DataCivil, ate: DataCivil) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(de) || !/^\d{4}-\d{2}-\d{2}$/.test(ate) || de > ate) throw new ErroAcesso('dados_invalidos');
}

function aplicarFiltro(lista: LinhaDistribuicao[], f: FiltroDistribuicao): LinhaDistribuicao[] {
  const termo = normalizar(f.busca ?? '');
  return lista.filter(
    (l) =>
      (!f.conteudoId || l.conteudoId === f.conteudoId) &&
      (!f.categoriaId || l.categoriaId === f.categoriaId) &&
      (!f.planoId || l.planoId === f.planoId) &&
      (!f.situacao || l.situacao === f.situacao) &&
      (!f.entregues || l.situacao === 'realizada' || l.situacao === 'interrompida') &&
      (!f.regra || l.regra === f.regra) &&
      (!termo || normalizar(l.nome).includes(termo) || l.numero.includes(termo)),
  );
}

export async function listarDistribuicoes(op: Operador | null, filtro: FiltroDistribuicao): Promise<LinhaDistribuicao[]> {
  exigir(op, 'distribuicao', 'visualizar');
  validarPeriodo(filtro.de, filtro.ate);
  return aplicarFiltro(linhas(await carregar(), filtro.de, filtro.ate), filtro);
}

export const COLUNAS_EXPORTACAO_DISTRIBUICAO = [
  { chave: 'data', titulo: 'Data' },
  { chave: 'numero', titulo: 'Número do assinante' },
  { chave: 'nome', titulo: 'Assinante' },
  { chave: 'plano', titulo: 'Plano' },
  { chave: 'conteudo', titulo: 'Conteúdo' },
  { chave: 'categoria', titulo: 'Categoria' },
  { chave: 'regra', titulo: 'Tipo de distribuição' },
  { chave: 'situacao', titulo: 'Situação' },
] as const;
export type ColunaExportacaoDistribuicao = (typeof COLUNAS_EXPORTACAO_DISTRIBUICAO)[number]['chave'];

export async function exportarDistribuicoes(op: Operador | null, filtro: FiltroDistribuicao, colunas: ColunaExportacaoDistribuicao[], descricao: string, agora: Date = new Date()) {
  exigir(op, 'distribuicao', 'exportar');
  if (!colunas.length) throw new ErroAcesso('dados_invalidos');
  const lista = await listarDistribuicoes(op, filtro);
  if (!lista.length) throw new ErroAcesso('dados_invalidos');
  const valores: Record<ColunaExportacaoDistribuicao, (l: LinhaDistribuicao) => string> = {
    data: (l) => formatarDataCivil(l.data),
    numero: (l) => l.numero,
    nome: (l) => l.nome,
    plano: (l) => l.plano,
    conteudo: (l) => l.conteudo ?? '',
    categoria: (l) => l.categoria ?? '',
    regra: (l) => (l.regra ? ROTULO_REGRA[l.regra] : ''),
    situacao: (l) => ROTULO_SITUACAO_DISTRIBUICAO[l.situacao],
  };
  const escolhidas: ColunaCsv<LinhaDistribuicao>[] = COLUNAS_EXPORTACAO_DISTRIBUICAO.filter((c) => colunas.includes(c.chave)).map((c) => ({ chave: c.chave, titulo: c.titulo, valor: valores[c.chave] }));
  const conteudo = gerarCsvTabela(escolhidas, lista);
  await registrarOperacao(op, 'distribuicao', 'exportar', { tipo: 'exportacao', id: null, rotulo: 'Histórico de distribuição (CSV)' }, `${lista.length} registros; filtros: ${descricao}; colunas: ${escolhidas.map((c) => c.titulo).join(', ')}`);
  return { nome: `distribuicao-365-${dataCivil(agora)}.csv`, conteudo, quantidade: lista.length };
}

/* Central de distribuição (B29, seções 8 e 9) */

export interface IndicadorDistribuicao {
  chave: string;
  titulo: string;
  valor: number;
  descricao: string;
  /** Lista que forma o número, com os mesmos critérios. */
  para: string;
}

export type FaixaAcervo = 'sem' | 'esgotando' | 'com';
export interface AcervoDaPessoa {
  assinanteId: Id;
  nome: string;
  numero: string;
  plano: string;
  ineditos: number;
  faixa: FaixaAcervo;
  ultimaDistribuicao: DataCivil | null;
}

export interface CoberturaCategoria {
  categoriaId: Id;
  nome: string;
  disponiveis: number;
  reutilizaveis: number;
  baixa: boolean;
}

export interface CentralDistribuicao {
  de: DataCivil;
  ate: DataCivil;
  hoje: DataCivil;
  configuracao: ConfiguracaoDistribuicao;
  indicadores: IndicadorDistribuicao[];
  cobertura: {
    categorias: CoberturaCategoria[];
    /** Próximos dias com conteúdo definido pela equipe (data específica ou calendário). */
    diasConfirmados: DataCivil[];
    /** Próximos dias sem programação: o motor escolhe do acervo de cada pessoa (projeção). */
    diasSemProgramacao: DataCivil[];
    pessoas: AcervoDaPessoa[];
    medianaIneditos: number | null;
    menorReserva: number | null;
    /** Áudios novos, liberados a todos os planos, para todas as pessoas terem o horizonte coberto. */
    necessidadeEstimada: number;
    naoUtilizados: Array<{ id: Id; titulo: string }>;
  };
  /** Mesmo arquivo em mais de um conteúdo: possível duplicação a revisar (seção 4). */
  duplicacoes: Array<{ midiaId: Id; conteudos: Array<{ id: Id; titulo: string }> }>;
  /** Arquivo trocado depois de entregue: quem recebeu não recebe de novo (seção 4). */
  substituicoes: Array<{ id: Id; titulo: string; entregasComVersaoAnterior: number }>;
  execucoes: ExecucaoDistribuicao[];
}

export async function obterCentralDistribuicao(op: Operador | null, periodo: { de: DataCivil; ate: DataCivil }, agora: Date = new Date()): Promise<CentralDistribuicao> {
  exigir(op, 'distribuicao', 'visualizar');
  validarPeriodo(periodo.de, periodo.ate);
  const c = await carregar();
  const hoje = dataCivil(agora);
  const { de, ate } = periodo;
  const lista = linhas(c, de, ate);
  const conta = (s: SituacaoLinha) => lista.filter((l) => l.situacao === s).length;
  const pessoasCom = (s: SituacaoLinha[]) => new Set(lista.filter((l) => s.includes(l.situacao)).map((l) => l.assinanteId)).size;
  const previstas = diasDoPeriodo(de, ate).reduce((t, d) => t + elegiveisNaData(c.crm, d).length, 0);
  const q = (extra: Record<string, string> = {}) => `/admin/editorial/historico?${new URLSearchParams({ de, ate, ...extra })}`;

  // Disponíveis hoje para alguém: avaliados sem histórico e com todos os planos.
  const avaliadosHoje = avaliarConteudos({ assinanteId: '', data: hoje, espaco: ESPACO, planoId: ACESSO_INSTITUCIONAL, conteudos: c.acervo, historico: [], calendario: c.calendario, configuracao: c.configuracao });
  const disponiveis = avaliadosHoje.filter((a) => a.motivos.length === 0).map((a) => c.conteudos.get(a.conteudoId) as Conteudo);
  const reutilizaveis = disponiveis.filter((x) => x.reutilizavel && (x.classificacaoTemporal === 'atemporal' || x.classificacaoTemporal === 'exclusivo'));

  // Acervo inédito de cada pessoa com acesso hoje, pela mesma avaliação do motor.
  const pessoas: AcervoDaPessoa[] = elegiveisNaData(c.crm, hoje).map((r) => {
    const historico = historicoDe(c.todas, r.assinante.id);
    const ineditos = reservaInedita({ assinanteId: r.assinante.id, data: hoje, espaco: ESPACO, planoId: r.plano?.id ?? null, conteudos: c.acervo, historico, configuracao: c.configuracao });
    return {
      assinanteId: r.assinante.id,
      nome: r.assinante.nome,
      numero: r.assinante.numeroPublico,
      plano: r.plano?.nome ?? 'Sem plano',
      ineditos,
      faixa: ineditos === 0 ? 'sem' : ineditos < c.configuracao.alertaDias ? 'esgotando' : 'com',
      ultimaDistribuicao: historico.map((d) => d.data).sort().at(-1) ?? null,
    };
  });
  const reservas = pessoas.map((p) => p.ineditos);
  const menorReserva = reservas.length ? Math.min(...reservas) : null;
  const horizonte = diasDoPeriodo(hoje, somarDias(hoje, c.configuracao.horizonteDias - 1));
  const confirmados = new Set([
    ...c.calendario.filter((p) => p.espaco === ESPACO).map((p) => p.data),
    ...c.acervo.filter((x) => x.classificacaoTemporal === 'data_especifica' && x.dataEspecifica).map((x) => x.dataEspecifica as DataCivil),
  ]);

  const entregues = new Set(c.todas.flatMap((d) => (d.conteudoId ? [d.conteudoId] : [])));
  const categorias = new Map<Id, CoberturaCategoria>();
  for (const x of c.acervo) {
    const k = c.categorias.get(x.categoriaId);
    if (!k) continue;
    const item = categorias.get(k.id) ?? { categoriaId: k.id, nome: k.nome, disponiveis: 0, reutilizaveis: 0, baixa: false };
    if (disponiveis.includes(x)) item.disponiveis += 1;
    if (reutilizaveis.includes(x)) item.reutilizaveis += 1;
    categorias.set(k.id, item);
  }
  for (const item of categorias.values()) item.baixa = item.disponiveis <= 2;

  const porMidia = new Map<Id, Conteudo[]>();
  // Só o acervo do áudio do dia: é onde um arquivo repetido faria a mesma gravação chegar duas vezes.
  for (const x of c.acervo.filter((y) => y.midiaId)) porMidia.set(x.midiaId as Id, [...(porMidia.get(x.midiaId as Id) ?? []), x]);
  const versaoAtual = new Map(c.editorial.midias.map((m) => [m.id, m.versao]));
  const substituicoes = new Map<Id, number>();
  for (const d of c.todas) {
    const x = d.conteudoId ? c.conteudos.get(d.conteudoId) : undefined;
    const atual = x?.midiaId ? versaoAtual.get(x.midiaId) : undefined;
    if (x && d.midiaVersao != null && atual !== undefined && atual > d.midiaVersao) substituicoes.set(x.id, (substituicoes.get(x.id) ?? 0) + 1);
  }

  const indicadores: IndicadorDistribuicao[] = [
    { chave: 'previstas', titulo: 'Previstas', valor: previstas, descricao: 'Uma por pessoa com acesso, por dia do período', para: q() },
    { chave: 'realizadas', titulo: 'Realizadas', valor: conta('realizada'), descricao: 'Entregues e ainda no ar', para: q({ situacao: 'realizada' }) },
    { chave: 'pendentes', titulo: 'Pendentes', valor: conta('pendente'), descricao: 'Pessoa com acesso e sem registro na data', para: q({ situacao: 'pendente' }) },
    { chave: 'interrompidas', titulo: 'Interrompidas', valor: conta('interrompida'), descricao: 'Entregues, mas o conteúdo saiu do ar depois', para: q({ situacao: 'interrompida' }) },
    { chave: 'atendidos', titulo: 'Assinantes atendidos', valor: pessoasCom(['realizada', 'interrompida']), descricao: 'Receberam ao menos um áudio no período', para: q({ entregues: '1' }) },
    { chave: 'sem_conteudo', titulo: 'Assinantes sem conteúdo elegível', valor: pessoasCom(['sem_conteudo']), descricao: `${conta('sem_conteudo')} ${conta('sem_conteudo') === 1 ? 'ocorrência' : 'ocorrências'} no período`, para: q({ situacao: 'sem_conteudo' }) },
    { chave: 'disponiveis', titulo: 'Conteúdos disponíveis', valor: disponiveis.length, descricao: 'Podem ir para o áudio do dia hoje, em algum plano', para: '/admin/editorial/central#cobertura' },
    { chave: 'reutilizaveis', titulo: 'Conteúdos reutilizáveis', valor: reutilizaveis.length, descricao: 'Do acervo, para quem ainda não recebeu', para: '/admin/editorial/central#cobertura' },
    { chave: 'ineditos', titulo: 'Inéditos por assinante', valor: mediana(reservas) ?? 0, descricao: 'Mediana hoje; cada pessoa tem o próprio número', para: '/admin/editorial/central?acervo=todos#acervo' },
    { chave: 'duplicidades', titulo: 'Duplicidades impedidas', valor: c.execucoes.filter((e) => e.data >= de && e.data <= ate).reduce((t, e) => t + e.duplicidadesImpedidas, 0), descricao: 'Processamentos repetidos que não geraram segundo envio', para: '/admin/editorial/central#execucoes' },
  ];

  return {
    de,
    ate,
    hoje,
    configuracao: c.configuracao,
    indicadores,
    cobertura: {
      categorias: [...categorias.values()].sort((a, b) => a.disponiveis - b.disponiveis || a.nome.localeCompare(b.nome, 'pt-BR')),
      diasConfirmados: horizonte.filter((d) => confirmados.has(d)),
      diasSemProgramacao: horizonte.filter((d) => !confirmados.has(d)),
      pessoas: pessoas.sort((a, b) => a.ineditos - b.ineditos || a.nome.localeCompare(b.nome, 'pt-BR')),
      medianaIneditos: mediana(reservas),
      menorReserva,
      necessidadeEstimada: menorReserva === null ? 0 : Math.max(0, c.configuracao.horizonteDias - menorReserva),
      naoUtilizados: disponiveis.filter((x) => !entregues.has(x.id)).map((x) => ({ id: x.id, titulo: x.titulo })),
    },
    duplicacoes: [...porMidia.entries()].filter(([, l]) => l.length > 1).map(([midiaId, l]) => ({ midiaId, conteudos: l.map((x) => ({ id: x.id, titulo: x.titulo })) })),
    substituicoes: [...substituicoes.entries()].map(([id, n]) => ({ id, titulo: c.conteudos.get(id)?.titulo ?? id, entregasComVersaoAnterior: n })),
    execucoes: c.execucoes.slice(0, 10),
  };
}

/* Processamento diário demonstrativo (seção 6) */

export async function processarDistribuicaoDoDia(op: Operador | null, agora: Date = new Date()): Promise<ExecucaoDistribuicao> {
  exigir(op, 'distribuicao', 'gerenciar');
  const data = dataCivil(agora);
  const [crm, configuracao] = await Promise.all([carregarBaseAdministrativa(), repositorios.distribuicao.obterConfiguracao()]);
  const elegiveis = elegiveisNaData(crm, data);
  let criadas = 0;
  let semConteudo = 0;
  let duplicidadesImpedidas = 0;
  for (const r of elegiveis) {
    const { distribuicao, criada } = await repositorios.distribuicao.distribuir(r.assinante.id, data);
    if (!criada) duplicidadesImpedidas += 1;
    else if (distribuicao.conteudoId) criadas += 1;
    else semConteudo += 1;
  }
  const execucao: ExecucaoDistribuicao = { id: `exec-${agora.getTime()}`, data, espaco: ESPACO, iniciadaEm: agora.toISOString(), por: op.autor.nome, configuracaoVersao: configuracao.versao, elegiveis: elegiveis.length, criadas, semConteudo, duplicidadesImpedidas };
  await repositorios.distribuicao.registrarExecucao(execucao);
  await registrarOperacao(op, 'distribuicao', 'gerenciar', { tipo: 'distribuicao', id: execucao.id, rotulo: `Processamento de ${formatarDataCivil(data)}` }, `${elegiveis.length} pessoas com acesso; ${criadas} entregas novas; ${semConteudo} sem conteúdo elegível; ${duplicidadesImpedidas} já existiam`);
  return execucao;
}

/* Simulador (B30, seção 10): nada é gravado */

export interface PedidoSimulacao {
  data: DataCivil;
  assinanteId?: Id | null;
  /** Plano para a simulação. Vazio: o plano atual da pessoa (ou todos os planos, sem pessoa). */
  planoId?: Id | null;
  categoriaId?: Id | null;
  conteudoId?: Id | null;
  segmentoId?: Id | null;
}

export interface ResultadoSimulacaoPessoa {
  assinanteId: Id | null;
  nome: string;
  numero: string;
  plano: string;
  comAcesso: boolean;
  conteudoId: Id | null;
  conteudo: string | null;
  regra: RegraDistribuicao;
  /** Inéditos restantes depois desta escolha. */
  restantes: number;
  /** Registro que já existe na data, se houver. A simulação mostra o que o motor decidiria. */
  registroExistente: { conteudo: string | null; regra: RegraDistribuicao } | null;
}

export interface ResultadoSimulacao {
  pedido: PedidoSimulacao;
  configuracao: Pick<ConfiguracaoDistribuicao, 'versao' | 'modo' | 'ordem' | 'alertaDias'>;
  pessoa: ResultadoSimulacaoPessoa | null;
  avaliados: Array<{ conteudoId: Id; titulo: string; categoria: string; motivos: string[]; passo: RegraDistribuicao | null; selecionado: boolean }>;
  /** Simulação por segmento: uma linha por pessoa. */
  segmento: { nome: string; pessoas: ResultadoSimulacaoPessoa[] } | null;
  insuficiencias: string[];
}

function simularPessoa(c: Carga, pedido: PedidoSimulacao, r: RegistroCRM | null) {
  const assinanteId = r?.assinante.id ?? 'simulacao';
  const planoId = pedido.planoId ?? (r ? (r.plano?.id ?? null) : ACESSO_INSTITUCIONAL);
  const historico = r ? historicoAntesDe(c.todas, assinanteId, pedido.data) : [];
  const entrada = { assinanteId, data: pedido.data, espaco: ESPACO, planoId, conteudos: c.acervo, historico, calendario: c.calendario, configuracao: c.configuracao, categoriaId: pedido.categoriaId ?? null };
  const decisao = decidirComExplicacao(entrada);
  const restantes = Math.max(0, decisao.avaliados.filter((a) => a.motivos.length === 0).length - (decisao.conteudoId ? 1 : 0));
  const existente = r ? c.todas.find((d) => d.assinanteId === assinanteId && d.data === pedido.data && d.espaco === ESPACO) : undefined;
  const planoNome = planoId === ACESSO_INSTITUCIONAL ? 'Todos os planos' : (c.crm.planos.find((p) => p.id === planoId)?.nome ?? 'Sem plano');
  const pessoa: ResultadoSimulacaoPessoa = {
    assinanteId: r?.assinante.id ?? null,
    nome: r?.assinante.nome ?? 'Pessoa nova, sem histórico',
    numero: r?.assinante.numeroPublico ?? '',
    plano: planoNome,
    comAcesso: r ? avaliarAcesso(r.assinatura, instante(pedido.data)).acessoConteudo || !!pedido.planoId : true,
    conteudoId: decisao.conteudoId,
    conteudo: decisao.conteudoId ? (c.conteudos.get(decisao.conteudoId)?.titulo ?? null) : null,
    regra: decisao.regra,
    restantes,
    registroExistente: existente ? { conteudo: existente.conteudoId ? (c.conteudos.get(existente.conteudoId)?.titulo ?? 'Conteúdo removido') : null, regra: existente.regra } : null,
  };
  return { pessoa, decisao };
}

export async function simularDistribuicao(op: Operador | null, pedido: PedidoSimulacao, agora: Date = new Date()): Promise<ResultadoSimulacao> {
  exigir(op, 'distribuicao', 'visualizar');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(pedido.data)) throw new ErroAcesso('dados_invalidos');
  const c = await carregar();
  const configuracao = { versao: c.configuracao.versao, modo: c.configuracao.modo, ordem: c.configuracao.ordem, alertaDias: c.configuracao.alertaDias };
  const insuficiencias: string[] = [];

  if (pedido.segmentoId) {
    const segmento = c.crm.segmentos.find((s) => s.id === pedido.segmentoId);
    if (!segmento) throw new ErroEditorial('Este segmento não existe mais. Escolha outro.');
    const membros = filtrarRegistros(c.crm, { segmentoId: segmento.id }, agora);
    const pessoas = membros.map((r) => simularPessoa(c, pedido, r).pessoa);
    const sem = pessoas.filter((p) => p.comAcesso && !p.conteudoId).length;
    const pouco = pessoas.filter((p) => p.comAcesso && p.conteudoId && p.restantes < c.configuracao.alertaDias).length;
    if (sem) insuficiencias.push(`${sem} ${sem === 1 ? 'pessoa ficaria' : 'pessoas ficariam'} sem áudio inédito nesta data.`);
    if (pouco) insuficiencias.push(`${pouco} ${pouco === 1 ? 'pessoa ficaria' : 'pessoas ficariam'} com menos de ${c.configuracao.alertaDias} inéditos.`);
    return { pedido, configuracao, pessoa: null, avaliados: [], segmento: { nome: segmento.nome, pessoas }, insuficiencias };
  }

  const registro = pedido.assinanteId ? (c.crm.registros.find((r) => r.assinante.id === pedido.assinanteId) ?? null) : null;
  if (pedido.assinanteId && !registro) throw new ErroEditorial('Este assinante não está na base. Escolha outra pessoa.');
  const { pessoa, decisao } = simularPessoa(c, pedido, registro);
  if (!pessoa.comAcesso) insuficiencias.push('Na data escolhida esta pessoa não tem acesso ao conteúdo: o motor não entregaria nada.');
  if (!decisao.conteudoId) insuficiencias.push('Nenhum conteúdo inédito elegível. O motor registraria a ocorrência e não repetiria um áudio antigo.');
  else if (pessoa.restantes < c.configuracao.alertaDias) insuficiencias.push(`Depois desta entrega restariam ${pessoa.restantes} inéditos para esta pessoa.`);
  const avaliados = decisao.avaliados
    .filter((a) => !pedido.conteudoId || a.conteudoId === pedido.conteudoId)
    .map((a) => {
      const x = c.conteudos.get(a.conteudoId);
      return {
        conteudoId: a.conteudoId,
        titulo: x?.titulo ?? a.conteudoId,
        categoria: (x && c.categorias.get(x.categoriaId)?.nome) ?? '',
        motivos: a.motivos,
        passo: a.passo,
        selecionado: a.conteudoId === decisao.conteudoId,
      };
    })
    .sort((a, b) => Number(b.selecionado) - Number(a.selecionado) || a.motivos.length - b.motivos.length || a.titulo.localeCompare(b.titulo, 'pt-BR'));
  return { pedido, configuracao, pessoa, avaliados, segmento: null, insuficiencias };
}

/* Configuração do motor (C22, ADM Master) */

export async function obterConfiguracaoMotor(op: Operador | null) {
  exigir(op, 'config_distribuicao', 'visualizar');
  return repositorios.distribuicao.listarConfiguracoes();
}

export interface PedidoConfiguracao {
  modo: ModoDistribuicao;
  ordem: OrdemReutilizacao;
  alertaDias: number;
  horizonteDias: number;
  motivo: string;
}

/** Nova versão; decisões passadas guardam a versão usada e não são recalculadas (RN-16.2). */
export async function salvarConfiguracaoMotor(op: Operador | null, p: PedidoConfiguracao, agora: Date = new Date()): Promise<ConfiguracaoDistribuicao> {
  exigir(op, 'config_distribuicao', 'editar');
  const motivo = p.motivo.trim();
  if (!Number.isInteger(p.alertaDias) || p.alertaDias < 1 || p.alertaDias > 90 || !Number.isInteger(p.horizonteDias) || p.horizonteDias < 7 || p.horizonteDias > 90 || motivo.length < 10) throw new ErroAcesso('dados_invalidos');
  const atual = await repositorios.distribuicao.obterConfiguracao();
  const nova: ConfiguracaoDistribuicao = { versao: atual.versao + 1, modo: p.modo, ordem: p.ordem, alertaDias: p.alertaDias, horizonteDias: p.horizonteDias, alteradaEm: agora.toISOString(), alteradaPor: op.autor.nome, motivo };
  await repositorios.distribuicao.salvarConfiguracao(nova);
  await registrarOperacao(op, 'config_distribuicao', 'editar', { tipo: 'configuracao', id: `v${nova.versao}`, rotulo: `Motor de distribuição, versão ${nova.versao}` }, motivo);
  return nova;
}

/* Diagnóstico (seção 22): histórico técnico minimizado, só ADM Master */

export interface DiagnosticoDistribuicao {
  pessoa: { assinanteId: Id; numero: string; plano: string; comAcessoHoje: boolean };
  ineditosHoje: number;
  decisaoHoje: { conteudo: string | null; regra: RegraDistribuicao; registrada: boolean };
  distribuicoes: Array<{ data: DataCivil; regra: RegraDistribuicao; conteudo: string | null; situacao: SituacaoDistribuicao; origem: string; configuracaoVersao: number | null; criadaEm: string }>;
}

export async function diagnosticarDistribuicao(op: Operador | null, numero: string, agora: Date = new Date()): Promise<DiagnosticoDistribuicao> {
  exigir(op, 'config_distribuicao', 'visualizar');
  const c = await carregar();
  // Aceita com ou sem o prefixo 365: comparamos só os dígitos.
  const digitos = (v: string) => v.replace(/\D/g, '').replace(/^365(?=\d{8}$)/, '');
  const r = c.crm.registros.find((x) => digitos(x.assinante.numeroPublico) === digitos(numero));
  if (!r) throw new ErroEditorial('Nenhum assinante com este número. Confira, por exemplo: 365-12345678.');
  const hoje = dataCivil(agora);
  const historico = historicoDe(c.todas, r.assinante.id);
  const registrada = historico.find((d) => d.data === hoje && d.espaco === ESPACO);
  const decisao = decidirComExplicacao({ assinanteId: r.assinante.id, data: hoje, espaco: ESPACO, planoId: r.plano?.id ?? null, conteudos: c.acervo, historico: historico.filter((d) => d.data < hoje), calendario: c.calendario, configuracao: c.configuracao });
  const titulo = (id: Id | null) => (id ? (c.conteudos.get(id)?.titulo ?? 'Conteúdo removido') : null);
  const origens = { acesso: 'Abertura da tela Hoje', processamento: 'Processamento diário', semente: 'Demonstração' } as const;
  return {
    pessoa: { assinanteId: r.assinante.id, numero: r.assinante.numeroPublico, plano: r.plano?.nome ?? 'Sem plano', comAcessoHoje: avaliarAcesso(r.assinatura, agora).acessoConteudo },
    ineditosHoje: decisao.avaliados.filter((a) => a.motivos.length === 0).length,
    decisaoHoje: registrada ? { conteudo: titulo(registrada.conteudoId), regra: registrada.regra, registrada: true } : { conteudo: titulo(decisao.conteudoId), regra: decisao.regra, registrada: false },
    distribuicoes: historico.slice(0, 30).map((d) => ({
      data: d.data,
      regra: d.regra,
      conteudo: titulo(d.conteudoId),
      situacao: situacaoDaDistribuicao(d, c.conteudos),
      origem: d.origem ? origens[d.origem] : 'Demonstração',
      configuracaoVersao: d.configuracaoVersao ?? null,
      criadaEm: formatarDataHora(d.criadaEm),
    })),
  };
}

/** Opções dos filtros do histórico e do simulador, com os mesmos dados da central. */
export async function opcoesDistribuicao(op: Operador | null) {
  exigir(op, 'distribuicao', 'visualizar');
  const c = await carregar();
  const categoriasUsadas = new Set(c.acervo.map((x) => x.categoriaId));
  return {
    pessoas: c.crm.registros.map((r) => ({ id: r.assinante.id, nome: r.assinante.nome, numero: r.assinante.numeroPublico })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    planos: c.crm.planos.map((p) => ({ id: p.id, nome: p.nome })),
    categorias: [...c.categorias.values()].filter((k) => categoriasUsadas.has(k.id)).map((k) => ({ id: k.id, nome: k.nome })),
    conteudos: c.acervo.map((x) => ({ id: x.id, titulo: x.titulo, categoriaId: x.categoriaId })).sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR')),
    segmentos: c.crm.segmentos.map((s) => ({ id: s.id, nome: s.nome })),
  };
}
