/**
 * Assinatura e pagamentos simulados (PROMPT 08). Faz o papel do servidor e do provedor de
 * pagamento só para demonstração: nenhuma cobrança real, nenhum PIX pagável, nenhum número
 * de cartão. A confirmação simulada atualiza a assinatura como o webhook fará na Fase 2.
 */
import { DIAS_GRATIS, PLANO_GRATIS } from '@/utils/acessoInstitucional';
import { somarDias } from '@/utils/datas';
import { VALIDADE_PIX_MINUTOS } from '@/config/comercial';
import { PARAMETROS_DEMONSTRATIVOS } from '@/config/financeiro';
import * as dados from '@/mocks/dados';
import { criarRepositorioLocal } from '@/storage/repositorioLocal';
import type { Assinatura, EventoAssinatura, MetodoPagamento, Pagamento, Plano } from '@/types';
import { ErroAcesso } from '@/types/erros';
import { montarCondicoes, novaVigencia, operacaoPara } from '@/utils/comercial';
import { dataCivil } from '@/utils/formatacao';
import type { CartaoDemonstracao, PagamentosRepository, PreviaCupom, PrivacidadeRepository, SolicitacaoExclusao } from '../contratos';
import { assinaturasSimuladas, carregarBase } from './baseLocal';
import { financeiroMock } from './financeiro';
import { planoAtual } from './catalogo';
import { registrarHistoricoFinanceiro } from './historicoFinanceiro';
import { esperar } from './latencia';

const pagamentosLocais = criarRepositorioLocal<Pagamento>('demo_pagamentos', { sincronizar: false });
const eventosLocais = criarRepositorioLocal<EventoAssinatura>('demo_eventos_assinatura', { sincronizar: false });
const exclusoesLocais = criarRepositorioLocal<SolicitacaoExclusao>('demo_exclusao_conta', { sincronizar: false });

const CARTOES: CartaoDemonstracao[] = [
  { id: 'aprovado', final: '0001', descricao: 'O banco aprova o pagamento' },
  { id: 'recusado', final: '0002', descricao: 'O banco recusa o pagamento' },
  { id: 'falha', final: '0003', descricao: 'A comunicação com o banco falha' },
];

const agoraIso = () => new Date().toISOString();

/** PIX vencido deixa de valer na leitura, sem depender de tarefa em segundo plano. */
function atualizarValidade(p: Pagamento): Pagamento {
  if (p.situacao === 'aguardando' && p.expiraEm && new Date(p.expiraEm).getTime() <= Date.now()) return { ...p, situacao: 'expirado', atualizadoEm: p.expiraEm };
  return p;
}

async function todosPagamentos(assinanteId: string): Promise<Pagamento[]> {
  const locais = (await pagamentosLocais.listar().catch(() => [])).map((r) => r.dados);
  const porId = new Map([...dados.pagamentos, ...locais].filter((p) => p.assinanteId === assinanteId).map((p) => [p.id, p]));
  return [...porId.values()].map(atualizarValidade).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
}

/** Todos os pagamentos e eventos, para a administração (Fase 2: consultas no servidor). */
export async function todosOsPagamentos(): Promise<Pagamento[]> {
  const locais = (await pagamentosLocais.listar().catch(() => [])).map((r) => r.dados);
  return [...new Map([...dados.pagamentos, ...locais].map((p) => [p.id, p])).values()].map(atualizarValidade);
}

export async function todosOsEventos(): Promise<EventoAssinatura[]> {
  const locais = (await eventosLocais.listar().catch(() => [])).map((r) => r.dados);
  return [...dados.eventosAssinatura, ...locais];
}

async function obterDoTitular(assinanteId: string, id: string): Promise<Pagamento> {
  const p = (await todosPagamentos(assinanteId)).find((x) => x.id === id);
  if (!p) throw new ErroAcesso('desconhecido');
  return p;
}

const salvarPagamento = (p: Pagamento) => pagamentosLocais.salvar(p.id, { ...p, atualizadoEm: agoraIso() }).then((r) => r.dados);

/** Gravação feita pela central financeira (o servidor, na Fase 2). A transição é conferida antes. */
export const gravarPagamentoAdministrativo = salvarPagamento;

/** Tentativas falhas da mesma contratação nas últimas 24 horas pertencem à mesma venda (PROMPT 12). */
const JANELA_TENTATIVAS_MS = 24 * 60 * 60 * 1000;
function vendaDaTentativa(existentes: Pagamento[], planoId: string, operacao: Pagamento['operacao'], agora: Date): string | null {
  const anterior = existentes.find(
    (p) =>
      ['recusado', 'expirado', 'cancelado'].includes(p.situacao) &&
      p.condicoes.planoId === planoId &&
      p.operacao === operacao &&
      agora.getTime() - new Date(p.criadoEm).getTime() < JANELA_TENTATIVAS_MS &&
      !existentes.some((c) => c.confirmadoEm && c.criadoEm > p.criadoEm),
  );
  return anterior ? (anterior.vendaId ?? anterior.id) : null;
}

/** Valor que não cobre a regra financeira não é cobrado nem confirmado (PROMPT 12, seção 17). */
/** Regras do split carregadas só quando há cobrança (fora do pacote principal do aplicativo). */
const regrasFinanceiras = () => Promise.all([import('@/utils/financeiro'), import('@/utils/split'), import('./split')]);

/**
 * Cupom na demonstração: mesmas regras do servidor para a tela ficar igual. O limite por
 * pessoa não é conferido aqui (a sessão não chega ao adaptador); o servidor confere.
 */
async function avaliarCupomDemonstracao(plano: Plano, codigo: string, usosTotais: number, metodo: MetodoPagamento): Promise<PreviaCupom> {
  const [{ avaliarCupom }] = await regrasFinanceiras();
  const limpo = codigo.trim().toUpperCase();
  const cupom = (await financeiroMock.listarCupons()).find((c) => c.codigo === limpo);
  if (!cupom) return { valido: false, motivo: 'Este cupom não existe.', descontoCentavos: 0, finalCentavos: plano.precoCentavos };
  const hoje = new Date().toISOString().slice(0, 10);
  const motivo =
    cupom.status !== 'ativo' ? 'Este cupom não está ativo.'
    : hoje < cupom.vigenciaInicio ? 'Este cupom ainda não está valendo.'
    : hoje > cupom.vigenciaFim ? 'Este cupom expirou.'
    : !cupom.planosElegiveis.includes(plano.id) ? 'Este cupom não vale para este plano.'
    : cupom.automaticoPix && metodo !== 'pix' ? 'Este desconto vale só no PIX.'
    : cupom.limiteUsos !== null && usosTotais >= cupom.limiteUsos ? 'Este cupom já foi todo usado.'
    : null;
  const avaliacao = avaliarCupom(cupom, plano);
  if (!motivo && !avaliacao.compativel) return { valido: false, motivo: 'Com este desconto o valor não cobre a regra financeira.', descontoCentavos: 0, finalCentavos: plano.precoCentavos };
  return { valido: !motivo, motivo, descontoCentavos: motivo ? 0 : avaliacao.descontoCentavos, finalCentavos: motivo ? plano.precoCentavos : avaliacao.finalCentavos };
}

const cobreRegraFinanceira = async (p: Pick<Pagamento, 'valorCentavos' | 'condicoes'>) => {
  const [{ distribuicaoDaVenda }, , { regrasSplit }] = await regrasFinanceiras();
  return distribuicaoDaVenda(p.valorCentavos, p.condicoes.meses, p.condicoes.regraFinanceiraVersao, await regrasSplit()).valida;
};

async function registrarEvento(e: Omit<EventoAssinatura, 'id' | 'em'>) {
  const id = crypto.randomUUID();
  await eventosLocais.salvar(id, { ...e, id, em: agoraIso() });
}

async function assinaturaAtual(assinanteId: string): Promise<Assinatura | null> {
  return (await carregarBase()).assinaturas.get(assinanteId) ?? null;
}

const gravarAssinatura = (assinanteId: string, assinatura: Assinatura) => assinaturasSimuladas.salvar(assinanteId, { assinatura });

/**
 * Confirmação simulada (o que o webhook fará na Fase 2): atualiza a assinatura conforme a
 * operação. Número, histórico e registros pessoais não são tocados (RN-02.5).
 */
async function confirmar(p: Pagamento): Promise<Pagamento> {
  if (!(await cobreRegraFinanceira(p))) throw new ErroAcesso('dados_invalidos');
  const confirmado = await salvarPagamento({ ...p, situacao: 'confirmado', confirmadoEm: agoraIso() });
  const atual = await assinaturaAtual(p.assinanteId);
  const agora = new Date();
  const { inicio, vencimento } = novaVigencia(p.operacao, atual, p.condicoes.meses, agora);
  const base = { planoDe: atual?.planoId ?? null, planoPara: p.condicoes.planoId, pagamentoId: p.id, assinanteId: p.assinanteId };

  if (p.operacao === 'alteracao' && atual) {
    await gravarAssinatura(p.assinanteId, { ...atual, mudancaProgramada: { planoId: p.condicoes.planoId, aPartirDe: inicio, pagamentoId: p.id, condicoes: p.condicoes } });
    await registrarEvento({ ...base, tipo: 'alteracao_programada' });
    return confirmado;
  }
  const renovaSozinha = p.condicoes.cobranca === 'recorrente' && (p.operacao === 'renovacao' ? (atual?.recorrente ?? false) : false);
  const nova: Assinatura = {
    id: atual?.id ?? crypto.randomUUID(),
    assinanteId: p.assinanteId,
    planoId: p.condicoes.planoId,
    situacao: 'ativa',
    inicio: p.operacao === 'renovacao' && atual ? atual.inicio : inicio,
    vencimento,
    recorrente: renovaSozinha,
    canceladaEm: null,
    reativadaEm: p.operacao === 'reativacao' ? agora.toISOString() : (atual?.reativadaEm ?? null),
    condicoes: p.condicoes,
    mudancaProgramada: null,
  };
  await gravarAssinatura(p.assinanteId, nova);
  await registrarEvento({ ...base, tipo: p.operacao === 'alteracao' ? 'alteracao_aplicada' : p.operacao });
  return confirmado;
}

export const pagamentosMock: PagamentosRepository = {
  listar: async (assinanteId) => esperar(await todosPagamentos(assinanteId)),

  obter: async (assinanteId, id) => esperar((await todosPagamentos(assinanteId)).find((p) => p.id === id) ?? null),

  async iniciar({ assinanteId, planoId, operacao, metodo, parcelas, chaveIdempotencia, cupomCodigo }) {
    const existentes = await todosPagamentos(assinanteId);
    const repetido = existentes.find((p) => p.chaveIdempotencia === chaveIdempotencia);
    if (repetido) return esperar(repetido);
    // Cobrança igual ainda em aberto é reaproveitada: voltar e confirmar de novo não cria outra (seção 23).
    const emAberto = existentes.find((p) => p.situacao === 'aguardando' && p.condicoes.planoId === planoId && p.operacao === operacao && p.metodo === metodo && p.parcelas === parcelas && p.condicoes.cupomCodigo === cupomCodigo?.toUpperCase());
    if (emAberto) return esperar(emAberto);
    const plano = await planoAtual(planoId);
    if (!plano || plano.arquivadoEm) throw new ErroAcesso('dados_invalidos');
    const atual = await assinaturaAtual(assinanteId);
    // A operação é recalculada aqui (como fará o servidor): a tela não decide sozinha.
    if (operacaoPara(atual, planoId) !== operacao) throw new ErroAcesso('dados_invalidos');
    let condicoes;
    try {
      condicoes = montarCondicoes(plano, metodo, parcelas);
    } catch (erro) {
      throw new ErroAcesso('dados_invalidos', { cause: erro });
    }
    const agora = new Date();
    // A venda guarda a versão da regra de split vigente hoje (PROMPT 13, seção 3).
    const [, { regraVigenteEm }, { regrasSplit }] = await regrasFinanceiras();
    condicoes = { ...condicoes, regraFinanceiraVersao: regraVigenteEm(await regrasSplit(), dataCivil(agora)).versao };
    if (cupomCodigo) {
      const usos = existentes.filter((p) => p.condicoes.cupomCodigo === cupomCodigo.trim().toUpperCase()).length;
      const previa = await avaliarCupomDemonstracao(plano, cupomCodigo, usos, metodo);
      if (!previa.valido) throw new ErroAcesso('dados_invalidos');
      condicoes = { ...condicoes, valorCentavos: previa.finalCentavos, cupomCodigo: cupomCodigo.trim().toUpperCase(), cupomDescontoCentavos: previa.descontoCentavos };
    }
    const id = crypto.randomUUID();
    if (!(await cobreRegraFinanceira({ valorCentavos: condicoes.valorCentavos, condicoes }))) throw new ErroAcesso('dados_invalidos');
    const novo: Pagamento = {
      id,
      codigo: `DEMO-${id.replace(/\D/g, '').slice(0, 8).padEnd(8, '0')}`,
      assinanteId,
      operacao,
      condicoes,
      metodo,
      parcelas,
      valorCentavos: condicoes.valorCentavos,
      situacao: 'aguardando',
      criadoEm: agora.toISOString(),
      atualizadoEm: agora.toISOString(),
      confirmadoEm: null,
      expiraEm: metodo === 'pix' ? new Date(agora.getTime() + VALIDADE_PIX_MINUTOS * 60_000).toISOString() : null,
      chaveIdempotencia,
      cartaoFinal: null,
      motivoRecusa: null,
      reembolso: null,
      idExterno: null,
      vendaId: vendaDaTentativa(existentes, planoId, operacao, agora) ?? id,
      origem: 'aplicativo',
      parametrosVersao: PARAMETROS_DEMONSTRATIVOS.versao,
    };
    // Primeira contratação: a assinatura fica aguardando o pagamento, sem dar acesso (seção 16).
    if (!atual && operacao === 'contratacao')
      await gravarAssinatura(assinanteId, { id: crypto.randomUUID(), assinanteId, planoId, situacao: 'pendente', inicio: novo.criadoEm, vencimento: novo.criadoEm, recorrente: false, canceladaEm: null, reativadaEm: null, condicoes, mudancaProgramada: null });
    return esperar(await salvarPagamento(novo));
  },

  // Na demonstração o código é montado na tela a partir do código do pedido.
  obterCobrancaPix: async () => esperar(null),

  async preverCupom(planoId, codigo, metodo) {
    const plano = await planoAtual(planoId);
    if (!plano) throw new ErroAcesso('dados_invalidos');
    // Nenhum cupom de demonstração entra sozinho: sem código, segue o preço do plano.
    if (!codigo.trim()) return esperar({ valido: false, motivo: null, descontoCentavos: 0, finalCentavos: plano.precoCentavos });
    const usos = (await todosOsPagamentos()).filter((p) => p.condicoes.cupomCodigo === codigo.trim().toUpperCase()).length;
    return esperar(await avaliarCupomDemonstracao(plano, codigo, usos, metodo));
  },

  verificarPagamento: async (assinanteId, id) => esperar(await obterDoTitular(assinanteId, id)),

  // A demonstração simula o banco na própria tela, sem checkout externo.
  iniciarCobrancaCartao: async () => esperar(null),

  // A simulação de Sandbox é do provedor real; na demonstração usamos a própria tela.
  simularPagamentoSandbox: async () => esperar(undefined),

  listarCartoesDemonstracao: () => esperar(CARTOES),

  async pagarComCartao(assinanteId, id, cartao) {
    const p = await obterDoTitular(assinanteId, id);
    if (p.metodo !== 'cartao') throw new ErroAcesso('dados_invalidos');
    if (p.situacao !== 'aguardando') return esperar({ pagamento: p, resultado: p.situacao === 'confirmado' ? 'aprovado' : 'recusado' });
    const final = CARTOES.find((c) => c.id === cartao)?.final ?? null;
    await esperar(undefined);
    if (cartao === 'falha') return { pagamento: await salvarPagamento({ ...p, cartaoFinal: final }), resultado: 'falha' };
    if (cartao === 'recusado') return { pagamento: await salvarPagamento({ ...p, situacao: 'recusado', cartaoFinal: final, motivoRecusa: 'O banco não autorizou o pagamento.' }), resultado: 'recusado' };
    return { pagamento: await confirmar({ ...p, cartaoFinal: final }), resultado: 'aprovado' };
  },

  async simularRetornoPix(assinanteId, id, resultado) {
    const p = await obterDoTitular(assinanteId, id);
    if (p.metodo !== 'pix' || p.situacao !== 'aguardando') return esperar(p);
    if (resultado === 'expirado') return esperar(await salvarPagamento({ ...p, situacao: 'expirado', expiraEm: agoraIso() }));
    return esperar(await confirmar(p));
  },

  async solicitarReembolso(assinanteId, id, motivo) {
    const p = await obterDoTitular(assinanteId, id);
    if (p.situacao !== 'confirmado') throw new ErroAcesso('dados_invalidos');
    if (p.reembolso) return esperar(p);
    const salvo = await salvarPagamento({ ...p, reembolso: { solicitadaEm: agoraIso(), motivo: motivo?.trim() || null, situacao: 'em_analise', origem: 'assinante', valorSolicitadoCentavos: null } });
    await registrarHistoricoFinanceiro({ por: 'Assinante pelo aplicativo', acao: 'reembolso_solicitado', alvoId: p.id, de: null, para: 'em_analise', detalhe: 'Pedido de reembolso registrado.' }).catch(() => undefined);
    return esperar(salvo);
  },
};

export const operacoesAssinaturaMock = {
  async listarEventos(assinanteId: string): Promise<EventoAssinatura[]> {
    const locais = (await eventosLocais.listar().catch(() => [])).map((r) => r.dados);
    return esperar([...dados.eventosAssinatura, ...locais].filter((e) => e.assinanteId === assinanteId).sort((a, b) => b.em.localeCompare(a.em)));
  },

  async iniciarPeriodoGratis(assinanteId: string): Promise<void> {
    const atual = await assinaturaAtual(assinanteId);
    if (atual && atual.situacao !== 'pendente') throw new ErroAcesso('dados_invalidos');
    const hoje = dataCivil();
    await gravarAssinatura(assinanteId, {
      id: `gratis-${assinanteId}`,
      assinanteId,
      planoId: PLANO_GRATIS,
      situacao: 'ativa',
      inicio: hoje,
      vencimento: somarDias(hoje, DIAS_GRATIS - 1),
      recorrente: false,
      canceladaEm: null,
      reativadaEm: null,
      condicoes: null,
    });
    await registrarEvento({ assinanteId, tipo: 'periodo_gratis', planoDe: null, planoPara: PLANO_GRATIS, pagamentoId: null });
  },

  async confirmarGrupoGratis(assinanteId: string): Promise<void> {
    const atual = await assinaturaAtual(assinanteId);
    if (atual?.planoId === PLANO_GRATIS) await gravarAssinatura(assinanteId, { ...atual, grupoConfirmadoEm: agoraIso() });
  },

  async cancelar(assinanteId: string, motivo: string | null): Promise<Assinatura> {
    const atual = await assinaturaAtual(assinanteId);
    if (!atual || !['ativa', 'em_atraso'].includes(atual.situacao)) throw new ErroAcesso('dados_invalidos');
    const cancelada: Assinatura = { ...atual, situacao: 'cancelada', canceladaEm: agoraIso(), recorrente: false, mudancaProgramada: null };
    await gravarAssinatura(assinanteId, cancelada);
    await registrarEvento({ assinanteId, tipo: 'cancelamento', planoDe: atual.planoId, planoPara: null, pagamentoId: null, motivo: motivo?.trim() || null });
    return esperar(cancelada);
  },

  async definirRenovacaoAutomatica(assinanteId: string, ligada: boolean): Promise<Assinatura> {
    const atual = await assinaturaAtual(assinanteId);
    if (!atual || atual.situacao !== 'ativa' || atual.condicoes?.cobranca !== 'recorrente') throw new ErroAcesso('dados_invalidos');
    if (atual.recorrente === ligada) return esperar(atual);
    const nova = { ...atual, recorrente: ligada };
    await gravarAssinatura(assinanteId, nova);
    await registrarEvento({ assinanteId, tipo: ligada ? 'renovacao_automatica_ligada' : 'renovacao_automatica_desligada', planoDe: atual.planoId, planoPara: atual.planoId, pagamentoId: null });
    return esperar(nova);
  },
};

export const privacidadeMock: PrivacidadeRepository = {
  obterSolicitacaoExclusao: async (usuarioId) => esperar((await exclusoesLocais.obter(usuarioId).catch(() => null))?.dados ?? null),
  listarSolicitacoesExclusao: async () => esperar((await exclusoesLocais.listar().catch(() => [])).map((r) => ({ usuarioId: r.id, solicitacao: r.dados }))),
  async solicitarExclusao(usuarioId) {
    const pedido: SolicitacaoExclusao = { solicitadaEm: agoraIso(), situacao: 'registrada' };
    await exclusoesLocais.salvar(usuarioId, pedido);
    return esperar(pedido);
  },
  async desistirExclusao(usuarioId) {
    await exclusoesLocais.remover(usuarioId);
    await esperar(undefined);
  },
};
