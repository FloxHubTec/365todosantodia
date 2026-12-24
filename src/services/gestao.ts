/**
 * Gestão da Administração 365 (PROMPT 09). Telas chamam só este serviço; ele usa os
 * adaptadores e as regras puras (utils/crm, utils/indicadores, utils/engajamento).
 *
 * Toda ação verifica a permissão antes de chamar o adaptador e deixa registro da operação.
 * Isto não é segurança: na Fase 2 a autorização efetiva acontece no servidor (RN-08.6).
 */
import { repositorios } from '@/adapters';
import { suporteAtivo } from '@/adapters/suporte';
import type { PedidoAcaoAcesso } from '@/adapters/contratos';
import type {
  Acao,
  AcaoAcesso,
  AutorAdministrativo,
  BaseAdministrativa,
  Chamado,
  CriteriosCRM,
  Etiqueta,
  EventoAssinatura,
  Id,
  ModuloChave,
  Notificacao,
  ObservacaoAdministrativa,
  OcorrenciaTecnica,
  Pagamento,
  RegistroAdministrativo,
  RegistroCRM,
  Sessao,
} from '@/types';
import { ErroAcesso } from '@/types/erros';
import { avaliarAcesso, type SituacaoAcesso } from '@/utils/acesso';
import { chamadoEmAndamento, dataContratacao, ETIQUETAS_CALCULADAS, etiquetasDoRegistro, filtrarRegistros, noPeriodoGratis, ordenarRegistros, PREFIXO_CALCULADA, type CampoOrdemCRM, type EtiquetaCalculada, type OpcoesBusca } from '@/utils/crm';
import { gerarCsvTabela, type ColunaCsv } from '@/utils/csv';
import { listarAtividades, resumirEngajamento, type EntradaEngajamento, type TipoAtividade } from '@/utils/engajamento';
import { clienteConsulta, invalidarConsultas } from '@/lib/consulta';
import { formatarData, formatarDataHora } from '@/utils/formatacao';
import { calcularIndicadores, listarCancelamentos, resumirRenovacoes, serieAtivasPorPlano, serieEvolucaoBase, serieEventos, serieNovosAssinantes, serieVencimentos, type FiltroPainel } from '@/utils/indicadores';
import type { PeriodoCivil } from '@/utils/periodos';
import { calcularMetricasSuporte } from '@/utils/suporte';
import { liberadoNoPlano } from './elegibilidade';
import { pode, type ContextoAutorizacao } from './permissoes';

/** Quem opera o painel: permissões e identificação para o registro. */
export interface Operador {
  ctx: ContextoAutorizacao;
  autor: AutorAdministrativo;
  perfil: 'administrador' | 'master';
}

export function operadorDa(sessao: Sessao | null, ctx: ContextoAutorizacao | null): Operador | null {
  if (!sessao || !ctx || (sessao.perfil !== 'administrador' && sessao.perfil !== 'master')) return null;
  return { ctx, autor: { id: sessao.usuario.id, nome: sessao.usuario.nome }, perfil: sessao.perfil };
}

/** Verificação simulada também nas ações, não só nos menus (seção 39). */
export function exigir(op: Operador | null, modulo: ModuloChave, acao: Acao): asserts op is Operador {
  if (!op || !pode(op.ctx, modulo, acao)) throw new ErroAcesso('sem_permissao');
  // Sessão de suporte (PROMPT 14): os botões aparecem como a pessoa vê, mas nada é executado.
  if (suporteAtivo() && acao !== 'visualizar' && acao !== 'previsualizar') throw new ErroAcesso('somente_leitura');
}

export async function registrarOperacao(op: Operador, modulo: ModuloChave, acao: string, alvo: RegistroAdministrativo['alvo'], detalhe: string): Promise<void> {
  try {
    await repositorios.administracao.registrarOperacao({ autor: { ...op.autor, perfil: op.perfil }, modulo, acao, alvo, detalhe });
  } catch {
    // Falha no registro local não desfaz a operação demonstrativa.
  } finally {
    // Toda operação administrativa passa por aqui: as leituras em cache ficam antigas.
    invalidarConsultas();
  }
}

/**
 * Base administrativa compartilhada: várias telas e serviços leem a mesma base.
 * O cache curto evita repetir as mesmas consultas; uma gravação a invalida.
 */
export const carregarBaseAdministrativa = () =>
  clienteConsulta.fetchQuery({ queryKey: ['base', 'administrativa'], queryFn: () => repositorios.administracao.carregarBase() });

/* Dashboard (seções 6 a 10) */

export async function obterPainel(filtro: FiltroPainel, agora: Date = new Date()) {
  const base = await carregarBaseAdministrativa();
  const pessoas = new Set(filtrarRegistros(base, { planoId: filtro.planoId, situacao: filtro.situacao, segmentoId: filtro.segmentoId }, agora).map((r) => r.assinante.id));
  return {
    indicadores: calcularIndicadores(base, filtro, agora),
    series: {
      evolucao: serieEvolucaoBase(base, filtro, agora),
      novos: serieNovosAssinantes(base, filtro, agora),
      renovacoes: serieEventos(base, 'renovacao', filtro, agora),
      cancelamentos: serieEventos(base, 'cancelamento', filtro, agora),
      porPlano: serieAtivasPorPlano(base, filtro, agora),
      vencimentos: serieVencimentos(base, filtro, agora),
    },
    suporte: calcularMetricasSuporte(base.chamados.filter((c) => pessoas.has(c.assinanteId)), filtro.periodo),
    planos: base.planos,
    segmentos: base.segmentos,
    base,
  };
}

/* CRM (seções 11 a 13) */

export interface LinhaCRM extends RegistroCRM {
  etiquetas: Array<{ id: string; nome: string; tipo: 'manual' | 'calculada' }>;
}

export interface ConsultaCRM {
  criterios: CriteriosCRM;
  campo: CampoOrdemCRM;
  direcao: 'asc' | 'desc';
  pagina: number;
  tamanho: number;
}

const opcoesBusca = (op: Operador | null): OpcoesBusca => ({ permitirIdTecnico: op?.perfil === 'master' });

const linha = (base: BaseAdministrativa, r: RegistroCRM, agora: Date): LinhaCRM => ({ ...r, etiquetas: etiquetasDoRegistro(base, r, agora) });

export async function consultarCRM(op: Operador | null, c: ConsultaCRM, agora: Date = new Date()) {
  exigir(op, 'assinantes', 'visualizar');
  const base = await carregarBaseAdministrativa();
  const todos = ordenarRegistros(filtrarRegistros(base, c.criterios, agora, opcoesBusca(op)), c.campo, c.direcao);
  const inicio = (c.pagina - 1) * c.tamanho;
  const noGratis = base.registros.filter(noPeriodoGratis);
  const abertos = noGratis.filter((r) => avaliarAcesso(r.assinatura, agora).acessoConteudo).length;
  const passaram = new Set(base.eventos.filter((e) => e.tipo === 'periodo_gratis').map((e) => e.assinanteId));
  return {
    /** Período grátis: em andamento, encerrado sem contratar e quem contratou depois. */
    gratis: {
      abertos,
      noGrupo: noGratis.filter((r) => r.assinatura?.grupoConfirmadoEm).length,
      encerrados: noGratis.length - abertos,
      contrataram: base.registros.filter((r) => passaram.has(r.assinante.id) && r.assinatura && !noPeriodoGratis(r)).length,
    },
    itens: todos.slice(inicio, inicio + c.tamanho).map((r) => linha(base, r, agora)),
    total: todos.length,
    idsFiltrados: todos.map((r) => r.assinante.id),
    planos: base.planos,
    segmentos: base.segmentos,
    etiquetas: base.etiquetas.filter((e) => e.ativa),
  };
}

/* Exportação (seção 37) */

export type ColunaExportacaoCRM = 'numero' | 'nome' | 'email' | 'telefone' | 'plano' | 'situacao' | 'cadastro' | 'contratacao' | 'vencimento' | 'ultimo_acesso' | 'etiquetas';

export const COLUNAS_EXPORTACAO_CRM: Array<{ chave: ColunaExportacaoCRM; titulo: string; contato?: boolean }> = [
  { chave: 'numero', titulo: 'Número do assinante' },
  { chave: 'nome', titulo: 'Nome' },
  { chave: 'email', titulo: 'E-mail', contato: true },
  { chave: 'telefone', titulo: 'Telefone', contato: true },
  { chave: 'plano', titulo: 'Plano' },
  { chave: 'situacao', titulo: 'Situação da assinatura' },
  { chave: 'cadastro', titulo: 'Data de cadastro' },
  { chave: 'contratacao', titulo: 'Primeira contratação' },
  { chave: 'vencimento', titulo: 'Vencimento' },
  { chave: 'ultimo_acesso', titulo: 'Último acesso conhecido' },
  { chave: 'etiquetas', titulo: 'Etiquetas' },
];

export interface PedidoExportacaoCRM {
  criterios: CriteriosCRM;
  colunas: ColunaExportacaoCRM[];
  /** Pessoas marcadas na lista. Quando houver, só elas saem no arquivo. */
  selecionados: Id[];
  rotulosSituacao: Record<string, string>;
}

/**
 * Gera o CSV com as colunas escolhidas, só das pessoas filtradas ou marcadas. Nunca inclui
 * diário, humor, senhas, credenciais ou cartão: essas colunas não existem.
 */
export async function exportarCRM(op: Operador | null, p: PedidoExportacaoCRM, agora: Date = new Date()): Promise<{ nome: string; conteudo: string; quantidade: number }> {
  exigir(op, 'assinantes', 'exportar');
  if (p.colunas.length === 0) throw new ErroAcesso('dados_invalidos');
  const base = await carregarBaseAdministrativa();
  let lista = ordenarRegistros(filtrarRegistros(base, p.criterios, agora, opcoesBusca(op)), 'nome', 'asc');
  if (p.selecionados.length > 0) lista = lista.filter((r) => p.selecionados.includes(r.assinante.id));
  const valores: Record<ColunaExportacaoCRM, (r: RegistroCRM) => string> = {
    numero: (r) => r.assinante.numeroPublico,
    nome: (r) => r.assinante.nome,
    email: (r) => r.email,
    telefone: (r) => r.telefone,
    plano: (r) => r.plano?.nome ?? 'Sem plano',
    situacao: (r) => p.rotulosSituacao[r.assinatura?.situacao ?? 'sem_assinatura'] ?? '',
    cadastro: (r) => formatarData(r.cadastradoEm),
    contratacao: (r) => {
      const d = dataContratacao(base, r);
      return d ? formatarData(d) : '';
    },
    vencimento: (r) => (r.assinatura ? formatarData(r.assinatura.vencimento) : ''),
    ultimo_acesso: (r) => (r.ultimoAcessoEm ? formatarDataHora(r.ultimoAcessoEm) : 'Sem registro'),
    etiquetas: (r) => etiquetasDoRegistro(base, r, agora).map((e) => e.nome).join(', '),
  };
  const colunas: ColunaCsv<RegistroCRM>[] = COLUNAS_EXPORTACAO_CRM.filter((c) => p.colunas.includes(c.chave)).map((c) => ({ chave: c.chave, titulo: c.titulo, valor: valores[c.chave] }));
  const conteudo = gerarCsvTabela(colunas, lista);
  await registrarOperacao(op, 'assinantes', 'exportar', { tipo: 'exportacao', id: null, rotulo: 'Assinantes (CSV)' }, `${lista.length} registros; colunas: ${colunas.map((c) => c.titulo).join(', ')}${p.selecionados.length ? '; somente os marcados' : ''}`);
  return { nome: `assinantes-365-${agora.toISOString().slice(0, 10)}.csv`, conteudo, quantidade: lista.length };
}

/* Ficha individual (seções 14 e 15) */

export interface EventoLinhaDoTempo {
  id: string;
  em: string;
  tipo: string;
  descricao: string;
  origem: 'Aplicativo' | 'Equipe 365' | 'FloxHub' | 'Sistema';
  responsavel: string | null;
  resultado: string | null;
}

export interface FichaAssinante {
  registro: LinhaCRM;
  acesso: SituacaoAcesso;
  eventos: EventoAssinatura[];
  pagamentos: Pagamento[];
  chamados: Chamado[];
  acoesAcesso: AcaoAcesso[];
  comunicacoes: Notificacao[];
  ocorrencias: OcorrenciaTecnica[];
  totalOcorrencias: number;
  /** Segmentos que incluem a pessoa hoje. */
  segmentos: Array<{ id: Id; nome: string }>;
  etiquetasDisponiveis: Etiqueta[];
  engajamento: { distribuidos: number; iniciados: number; concluidos: number; jornadasIniciadas: number; jornadasConcluidas: number; ultimaAtividade: string | null };
  linhaDoTempo: EventoLinhaDoTempo[];
}

const TEXTO_EVENTO: Record<EventoAssinatura['tipo'], string> = {
  periodo_gratis: 'Período grátis iniciado',
  contratacao: 'Contratação',
  renovacao: 'Renovação',
  alteracao_programada: 'Troca de plano programada',
  alteracao_aplicada: 'Alteração de plano',
  reativacao: 'Reativação',
  cancelamento: 'Cancelamento pedido',
  renovacao_automatica_ligada: 'Renovação automática ligada',
  renovacao_automatica_desligada: 'Renovação automática desligada',
};

const TEXTO_ACAO: Record<AcaoAcesso['tipo'], string> = {
  liberacao_excepcional: 'Liberação excepcional de acesso',
  suspensao: 'Suspensão de acesso',
  restabelecimento: 'Acesso restabelecido',
  ajuste_vigencia: 'Ajuste de vigência',
  correcao_situacao: 'Correção da situação',
};

/** Linha do tempo operacional. Não substitui os logs técnicos, exclusivos do ADM Master. */
export function montarLinhaDoTempo(r: RegistroCRM, eventos: EventoAssinatura[], pagamentos: Pagamento[], chamados: Chamado[], acoes: AcaoAcesso[], comunicacoes: Notificacao[], agora: Date = new Date()): EventoLinhaDoTempo[] {
  const itens: EventoLinhaDoTempo[] = [{ id: 'cadastro', em: r.cadastradoEm, tipo: 'Cadastro', descricao: 'Conta criada no aplicativo.', origem: 'Aplicativo', responsavel: null, resultado: null }];
  for (const e of eventos) {
    const plano = r.plano?.id === e.planoPara ? r.plano.nome : null;
    itens.push({ id: e.id, em: e.em, tipo: TEXTO_EVENTO[e.tipo], descricao: e.motivo ? `Motivo informado: ${e.motivo}` : plano ? `Plano ${plano}.` : 'Registrado no histórico da assinatura.', origem: 'Aplicativo', responsavel: null, resultado: null });
  }
  for (const p of pagamentos) {
    if (p.situacao === 'confirmado' && p.confirmadoEm) itens.push({ id: `pag-${p.id}`, em: p.confirmadoEm, tipo: 'Confirmação demonstrativa de pagamento', descricao: `Cobrança ${p.codigo}.`, origem: 'Sistema', responsavel: null, resultado: 'Confirmado' });
    if (p.situacao === 'recusado') itens.push({ id: `pag-${p.id}`, em: p.atualizadoEm, tipo: 'Pagamento não aprovado', descricao: `Cobrança ${p.codigo}.`, origem: 'Sistema', responsavel: null, resultado: 'Recusado' });
    if (p.reembolso) itens.push({ id: `reemb-${p.id}`, em: p.reembolso.solicitadaEm, tipo: 'Pedido de reembolso', descricao: `Cobrança ${p.codigo}.`, origem: 'Aplicativo', responsavel: null, resultado: 'Em análise' });
  }
  if (r.assinatura?.situacao === 'expirada' && Date.parse(r.assinatura.vencimento) <= agora.getTime())
    itens.push({ id: 'expiracao', em: r.assinatura.vencimento, tipo: 'Expiração', descricao: 'A assinatura venceu sem renovação.', origem: 'Sistema', responsavel: null, resultado: null });
  for (const a of acoes) itens.push({ id: a.id, em: a.em, tipo: TEXTO_ACAO[a.tipo], descricao: a.justificativa, origem: 'Equipe 365', responsavel: a.autor.nome, resultado: null });
  for (const n of comunicacoes) itens.push({ id: n.id, em: n.criadaEm, tipo: 'Comunicação institucional', descricao: n.titulo, origem: 'Sistema', responsavel: null, resultado: n.lidaEm ? 'Lida' : 'Não lida' });
  for (const c of chamados) {
    itens.push({ id: `ch-${c.id}`, em: c.abertoEm, tipo: 'Pedido de ajuda aberto', descricao: `${c.numero}: ${c.assunto}`, origem: c.canal === 'aplicativo' ? 'Aplicativo' : 'Equipe 365', responsavel: c.responsavel?.nome ?? null, resultado: null });
    if (c.resolvidoEm) itens.push({ id: `chr-${c.id}`, em: c.resolvidoEm, tipo: 'Pedido de ajuda resolvido', descricao: `${c.numero}: ${c.assunto}`, origem: c.nivel === 'floxhub' ? 'FloxHub' : 'Equipe 365', responsavel: c.responsavel?.nome ?? null, resultado: 'Resolvido' });
  }
  return itens.sort((a, b) => b.em.localeCompare(a.em));
}

export async function obterFicha(op: Operador | null, assinanteId: Id, agora: Date = new Date()): Promise<FichaAssinante | null> {
  exigir(op, 'crm', 'visualizar');
  const base = await carregarBaseAdministrativa();
  const r = base.registros.find((x) => x.assinante.id === assinanteId);
  if (!r) return null;
  const eventos = base.eventos.filter((e) => e.assinanteId === assinanteId).sort((a, b) => b.em.localeCompare(a.em));
  const pagamentos = base.pagamentos.filter((p) => p.assinanteId === assinanteId).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  const chamados = base.chamados.filter((c) => c.assinanteId === assinanteId);
  const acoes = base.acoesAcesso.filter((a) => a.assinanteId === assinanteId);
  const [comunicacoes, ocorrencias, progresso, participacoes, distribuicoes] = await Promise.all([
    repositorios.notificacoes.listar(r.assinante.usuarioId),
    repositorios.diagnostico.listar(assinanteId).catch(() => []),
    repositorios.uso.listarProgresso(assinanteId).catch(() => []),
    repositorios.uso.listarParticipacoes(assinanteId).catch(() => []),
    repositorios.distribuicao.listarHistorico(assinanteId).catch(() => []),
  ]);
  const datas = [...progresso.map((p) => p.atualizadoEm), ...participacoes.map((p) => p.atualizadoEm)].sort();
  return {
    registro: linha(base, r, agora),
    acesso: avaliarAcesso(r.assinatura, agora),
    eventos,
    pagamentos,
    chamados,
    acoesAcesso: acoes,
    comunicacoes,
    // Detalhe técnico é da FloxHub (seção 32); a equipe 365 vê só a quantidade.
    ocorrencias: op.perfil === 'master' ? ocorrencias : [],
    totalOcorrencias: ocorrencias.length,
    segmentos: base.segmentos.filter((s) => filtrarRegistros(base, { segmentoId: s.id }, agora).some((x) => x.assinante.id === assinanteId)).map((s) => ({ id: s.id, nome: s.nome })),
    etiquetasDisponiveis: base.etiquetas.filter((e) => e.ativa),
    engajamento: {
      distribuidos: distribuicoes.length,
      iniciados: progresso.length,
      concluidos: progresso.filter((p) => p.concluidoEm).length,
      jornadasIniciadas: participacoes.length,
      jornadasConcluidas: participacoes.filter((p) => p.concluidaEm).length,
      ultimaAtividade: datas.at(-1) ?? null,
    },
    linhaDoTempo: montarLinhaDoTempo(r, eventos, pagamentos, chamados, acoes, comunicacoes, agora),
  };
}

/* Assinaturas, vencimentos, renovações e cancelamentos (seções 21, 23 a 25) */

export async function obterRenovacoes(op: Operador | null, filtro: FiltroPainel, agora: Date = new Date()) {
  exigir(op, 'assinaturas', 'visualizar');
  const base = await carregarBaseAdministrativa();
  return { resumo: resumirRenovacoes(base, filtro, agora), registros: new Map(base.registros.map((r) => [r.assinante.id, r])), planos: base.planos };
}

export async function obterCancelamentos(op: Operador | null, filtro: FiltroPainel, agora: Date = new Date()) {
  exigir(op, 'assinaturas', 'visualizar');
  const base = await carregarBaseAdministrativa();
  return { linhas: listarCancelamentos(base, filtro, agora), planos: base.planos };
}

export async function consultarAssinaturas(op: Operador | null, criterios: CriteriosCRM, agora: Date = new Date()) {
  exigir(op, 'assinaturas', 'visualizar');
  const base = await carregarBaseAdministrativa();
  const lista = filtrarRegistros(base, criterios, agora).filter((r) => r.assinatura);
  return { linhas: ordenarRegistros(lista, 'vencimento', 'asc').map((r) => linha(base, r, agora)), planos: base.planos, base };
}

/** Central de vencimentos (seção 23): a lista com a última comunicação registrada de cada pessoa. */
export async function obterVencimentos(op: Operador | null, criterios: CriteriosCRM, agora: Date = new Date()) {
  const { linhas, planos } = await consultarAssinaturas(op, { ...criterios, situacao: 'ativa' }, agora);
  const comunicacoes = await Promise.all(linhas.map((r) => ultimaComunicacao(r.assinante.usuarioId)));
  return { linhas: linhas.map((r, i) => ({ ...r, ultimaComunicacao: comunicacoes[i] ?? null })), planos };
}

/** Última comunicação registrada para a pessoa (avisos do aplicativo). */
export async function ultimaComunicacao(usuarioId: Id): Promise<Notificacao | null> {
  return (await repositorios.notificacoes.listar(usuarioId).catch(() => []))[0] ?? null;
}

/* Gestão de acessos (seção 22) */

export async function obterAcesso(op: Operador | null, assinanteId: Id, agora: Date = new Date()) {
  exigir(op, 'acessos', 'visualizar');
  const base = await carregarBaseAdministrativa();
  const r = base.registros.find((x) => x.assinante.id === assinanteId);
  if (!r) return null;
  const [conteudos, jornadas, acoes] = await Promise.all([repositorios.conteudos.listar({}), repositorios.conteudos.listarJornadas(), repositorios.acessos.listar(assinanteId)]);
  const avaliacao = avaliarAcesso(r.assinatura, agora);
  const planoId = avaliacao.acessoConteudo ? (r.assinatura?.planoId ?? null) : null;
  return {
    registro: linha(base, r, agora),
    avaliacao,
    elegiveis: { conteudos: conteudos.filter((c) => planoId && liberadoNoPlano(c, planoId)).length, totalConteudos: conteudos.length, jornadas: jornadas.filter((j) => planoId && liberadoNoPlano(j, planoId)).length, totalJornadas: jornadas.length },
    acoes,
    eventos: base.eventos.filter((e) => e.assinanteId === assinanteId).sort((a, b) => b.em.localeCompare(a.em)),
    planos: base.planos,
  };
}

export async function aplicarAcaoAcesso(op: Operador | null, pedido: Omit<PedidoAcaoAcesso, 'autor'>): Promise<AcaoAcesso> {
  exigir(op, 'acessos', 'autorizar');
  const acao = await repositorios.acessos.aplicar({ ...pedido, autor: op.autor });
  await registrarOperacao(op, 'acessos', acao.tipo, { tipo: 'assinante', id: pedido.assinanteId, rotulo: pedido.assinanteId }, `Antes: ${acao.antes.situacao ?? 'sem assinatura'}. Depois: ${acao.depois.situacao}, até ${formatarData(acao.depois.vencimento)}.`);
  return acao;
}

/* Etiquetas, segmentos e observações (seções 16 e 17) */

export async function salvarSegmento(op: Operador | null, segmento: Parameters<typeof repositorios.crm.salvarSegmento>[0], novo: boolean) {
  exigir(op, 'segmentos', novo ? 'criar' : 'editar');
  await repositorios.crm.salvarSegmento(segmento);
  await registrarOperacao(op, 'segmentos', novo ? 'criar' : 'editar', { tipo: 'segmento', id: segmento.id, rotulo: segmento.nome }, segmento.tipo === 'dinamico' ? 'Segmento dinâmico' : `Segmento estático com ${segmento.membros.length} pessoas`);
}

export async function excluirSegmento(op: Operador | null, id: Id, nome: string) {
  exigir(op, 'segmentos', 'excluir');
  await repositorios.crm.excluirSegmento(id);
  await registrarOperacao(op, 'segmentos', 'excluir', { tipo: 'segmento', id, rotulo: nome }, 'Segmento excluído');
}

export async function salvarEtiqueta(op: Operador | null, etiqueta: Parameters<typeof repositorios.crm.salvarEtiqueta>[0]) {
  exigir(op, 'segmentos', 'editar');
  await repositorios.crm.salvarEtiqueta(etiqueta);
  await registrarOperacao(op, 'segmentos', 'etiqueta', { tipo: 'etiqueta', id: etiqueta.id, rotulo: etiqueta.nome }, etiqueta.ativa ? 'Etiqueta salva' : 'Etiqueta desativada');
}

export async function marcarEtiqueta(op: Operador | null, assinanteId: Id, etiquetaId: Id, marcar: boolean) {
  exigir(op, 'segmentos', 'editar');
  if (marcar) await repositorios.crm.atribuirEtiqueta(assinanteId, etiquetaId, op.autor);
  else await repositorios.crm.removerEtiqueta(assinanteId, etiquetaId);
  await registrarOperacao(op, 'segmentos', marcar ? 'aplicar_etiqueta' : 'remover_etiqueta', { tipo: 'assinante', id: assinanteId, rotulo: assinanteId }, etiquetaId);
}

/** Etiquetas manuais e automáticas e segmentos, cada um com a quantidade de pessoas que abre. */
export async function obterRelacionamento(op: Operador | null, agora: Date = new Date()) {
  exigir(op, 'crm', 'visualizar');
  const base = await carregarBaseAdministrativa();
  const contar = (c: CriteriosCRM) => filtrarRegistros(base, c, agora).length;
  return {
    etiquetas: base.etiquetas.map((etiqueta) => ({ etiqueta, quantidade: etiqueta.ativa ? contar({ etiquetaId: etiqueta.id }) : 0 })),
    calculadas: (Object.keys(ETIQUETAS_CALCULADAS) as EtiquetaCalculada[]).map((chave) => ({ id: `${PREFIXO_CALCULADA}${chave}`, ...ETIQUETAS_CALCULADAS[chave], quantidade: contar({ etiquetaId: `${PREFIXO_CALCULADA}${chave}` }) })),
    segmentos: base.segmentos.map((segmento) => ({ segmento, quantidade: contar({ segmentoId: segmento.id }) })),
    planos: base.planos,
    etiquetasAtivas: base.etiquetas.filter((e) => e.ativa),
    total: base.registros.length,
  };
}

/** Observações só para FloxHub ficam fora da visão da equipe 365. */
export async function listarObservacoes(op: Operador | null, assinanteId: Id): Promise<ObservacaoAdministrativa[]> {
  exigir(op, 'observacoes', 'visualizar');
  const lista = await repositorios.crm.listarObservacoes(assinanteId);
  return op.perfil === 'master' ? lista : lista.filter((o) => o.visibilidade === 'equipe');
}

export async function salvarObservacao(op: Operador | null, o: Pick<ObservacaoAdministrativa, 'id' | 'assinanteId' | 'texto' | 'categoria' | 'visibilidade'>, nova: boolean) {
  exigir(op, 'observacoes', nova ? 'criar' : 'editar');
  if (o.visibilidade === 'floxhub' && op.perfil !== 'master') throw new ErroAcesso('sem_permissao');
  const salva = await repositorios.crm.salvarObservacao({ ...o, autor: op.autor });
  // O registro guarda que houve alteração, nunca o texto.
  await registrarOperacao(op, 'observacoes', nova ? 'criar' : 'editar', { tipo: 'observacao', id: salva.id, rotulo: o.assinanteId }, `Categoria ${o.categoria}`);
  return salva;
}

/* Engajamento autorizado (seção 26) */

async function entradasEngajamento(base: BaseAdministrativa, ids: Set<Id>): Promise<EntradaEngajamento[]> {
  return Promise.all(
    base.registros
      .filter((r) => ids.has(r.assinante.id) && r.assinatura)
      .map(async (r) => ({
        assinanteId: r.assinante.id,
        progresso: await repositorios.uso.listarProgresso(r.assinante.id).catch(() => []),
        participacoes: await repositorios.uso.listarParticipacoes(r.assinante.id).catch(() => []),
      })),
  );
}

export async function obterEngajamento(op: Operador | null, filtro: FiltroPainel, tipo: TipoAtividade | null, agora: Date = new Date()) {
  exigir(op, 'engajamento', 'visualizar');
  const base = await carregarBaseAdministrativa();
  const ids = new Set(filtrarRegistros(base, { planoId: filtro.planoId, situacao: filtro.situacao, segmentoId: filtro.segmentoId }, agora).map((r) => r.assinante.id));
  const [entradas, conteudos, jornadas, categorias] = await Promise.all([
    entradasEngajamento(base, ids),
    repositorios.conteudos.listar({ incluirNaoPublicados: true }),
    repositorios.conteudos.listarJornadas({ incluirNaoPublicados: true }),
    repositorios.categorias.listar(),
  ]);
  const todos = [...conteudos, ...(await repositorios.conteudos.listar({ ids: jornadas.flatMap((j) => j.etapas.flatMap((e) => e.conteudoIds)), incluirNaoPublicados: true }))];
  const unicos = [...new Map(todos.map((c) => [c.id, c])).values()];
  // Quem forma "usuários ativos": a mesma regra do resumo, para o número abrir a lista.
  const ativos = new Set((['acessados', 'jornadas_iniciadas', 'jornadas_concluidas'] as const).flatMap((t) => listarAtividades(entradas, unicos, jornadas, t, filtro.periodo).map((a) => a.assinanteId)));
  return {
    resumo: resumirEngajamento(entradas, unicos, jornadas, filtro.periodo),
    atividades: tipo ? listarAtividades(entradas, unicos, jornadas, tipo, filtro.periodo) : [],
    pessoasAtivas: base.registros.filter((r) => ativos.has(r.assinante.id)),
    registros: new Map(base.registros.map((r) => [r.assinante.id, r])),
    categorias: new Map(categorias.map((c) => [c.id, c.nome])),
    planos: base.planos,
    segmentos: base.segmentos,
  };
}

/* Indicadores de suporte para o painel (seção 30) */

export async function chamadosEmAndamentoDe(assinanteId: Id): Promise<number> {
  return (await repositorios.suporte.listar()).filter((c) => c.assinanteId === assinanteId && chamadoEmAndamento(c)).length;
}

export type { PeriodoCivil };
