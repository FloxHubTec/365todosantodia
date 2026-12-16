/**
 * Automações e relacionamento (PROMPT 11, seções 12 a 23; RN-16). Permissões verificadas aqui,
 * regras puras em `utils/relacionamento.ts`. Nada é enviado: o canal do aplicativo cria avisos
 * na central do assinante; e-mail e WhatsApp terminam em "executado em simulação".
 */
import { repositorios } from '@/adapters';
import { GATILHO } from '@/config/gatilhos';
import type { Automacao, CanalComunicacao, ConfiguracaoCanal, ExecucaoAutomacao, Id, ModeloMensagem, NaturezaComunicacao, StatusExecucao } from '@/types';
import { ErroEditorial } from '@/types/erros';
import { filtrarRegistros } from '@/utils/crm';
import { dataCivil } from '@/utils/formatacao';
import { normalizar } from '@/utils/texto';
import { CANAIS, CATEGORIAS_NOTIFICACAO, normalizarNotificacoes, type PreferenciasNotificacao } from '@/utils/preferenciasNotificacao';
import { metaDoModelo, motivoDeCancelamento, naturezaDa, permitidoPelaPessoa, planejarFila, processarItem, prontoParaSair, ROTULO_STATUS_EXECUCAO, validarModelo, validarModeloMeta, type ContextoRelacionamento } from '@/utils/relacionamento';
import { carregarBaseAdministrativa, exigir, registrarOperacao, type Operador } from './gestao';
import { pode } from './permissoes';

const repo = () => repositorios.relacionamento;

async function contexto(): Promise<ContextoRelacionamento> {
  const [base, distribuicoes, conteudos, jornadas, editorial, automacoes, modelos, canais] = await Promise.all([
    carregarBaseAdministrativa(),
    repositorios.distribuicao.listarTodas(),
    repositorios.distribuicao.listarAcervo(),
    repositorios.conteudos.listarJornadas(),
    repositorios.editorial.obterBase(),
    repo().listarAutomacoes(),
    repo().listarModelos(),
    repo().listarCanais(),
  ]);
  const preferencias = new Map<Id, PreferenciasNotificacao>();
  for (const r of base.registros) {
    const p = await repo().obterPreferencias(r.assinante.id);
    if (p) preferencias.set(r.assinante.id, p);
  }
  return { base, distribuicoes, conteudos, jornadas, moduloDaCategoria: new Map(editorial.categorias.map((c) => [c.id, c.modulo])), automacoes, modelos, canais, preferencias };
}

/* Fila (seção 20) */

export interface ResumoFila {
  novos: number;
  jaNaFila: number;
  duplicidadesImpedidas: number;
  processados: number;
  porStatus: Partial<Record<StatusExecucao, number>>;
}

/** Executa um item por vez, contando o limite diário por pessoa e canal. */
async function processar(ctx: ContextoRelacionamento, fila: ExecucaoAutomacao[], agora: Date): Promise<ExecucaoAutomacao[]> {
  const hoje = dataCivil(agora);
  const executadosHoje = new Map<string, number>();
  for (const i of fila) {
    const a = ctx.automacoes.find((x) => x.id === i.automacaoId);
    if (i.status === 'executado_simulacao' && dataCivil(new Date(i.atualizadaEm)) === hoje && a && naturezaDa(a) !== 'operacional') {
      const k = `${i.destinatarioId}:${i.canal}`;
      executadosHoje.set(k, (executadosHoje.get(k) ?? 0) + 1);
    }
  }
  const prontos = fila.filter((i) => prontoParaSair(i, agora)).sort((a, b) => a.programadaPara.localeCompare(b.programadaPara) || a.id.localeCompare(b.id));
  if (!prontos.length) return [];
  await repo().salvarItensFila(prontos.map((i) => ({ ...i, status: 'em_processamento' as const, atualizadaEm: agora.toISOString() })));
  const resultado: ExecucaoAutomacao[] = [];
  for (const i of prontos) {
    const k = `${i.destinatarioId}:${i.canal}`;
    const { item, aviso } = processarItem(i, ctx, executadosHoje.get(k) ?? 0, agora);
    if (aviso) {
      const notificacaoId = `aviso-${item.id}`;
      const tipo = GATILHO[item.evento.gatilho].grupo === 'conteudo' ? (item.evento.gatilho === 'novo_audio_diario' ? 'audio_diario' : 'conteudo') : GATILHO[item.evento.gatilho].grupo === 'avulso' ? 'sistema' : 'assinatura';
      await repositorios.notificacoes.registrar({ id: notificacaoId, usuarioId: aviso.usuarioId, tipo, titulo: aviso.titulo, corpo: aviso.corpo, destino: aviso.destino, criadaEm: agora.toISOString(), lidaEm: null });
      item.notificacaoId = notificacaoId;
    }
    const a = ctx.automacoes.find((x) => x.id === item.automacaoId);
    if (item.status === 'executado_simulacao' && a && naturezaDa(a) !== 'operacional') executadosHoje.set(k, (executadosHoje.get(k) ?? 0) + 1);
    resultado.push(item);
  }
  await repo().salvarItensFila(resultado);
  return resultado;
}

/** Planeja o que as automações ativas detectam e processa o que já pode sair. Demonstração: na Fase 2, o servidor faz isso a cada minuto. */
export async function processarFilaAgora(op: Operador | null, agora: Date = new Date()): Promise<ResumoFila> {
  exigir(op, 'automacoes', 'gerenciar');
  const ctx = await contexto();
  const fila = await repo().listarFila();
  const { itens, resumo } = planejarFila(ctx, fila, agora);
  await repo().salvarItensFila(itens);
  await cancelarIncompativeis(ctx, [...fila, ...itens], agora);
  const processados = await processar(ctx, await repo().listarFila(), agora);
  const porStatus: ResumoFila['porStatus'] = {};
  for (const i of processados) porStatus[i.status] = (porStatus[i.status] ?? 0) + 1;
  await registrarOperacao(op, 'automacoes', 'gerenciar', { tipo: 'automacao', id: null, rotulo: 'Processamento da fila' }, `${resumo.novos} novos; ${resumo.duplicidadesImpedidas} duplicidades impedidas; ${processados.length} processados`);
  return { ...resumo, processados: processados.length, porStatus };
}

async function cancelarIncompativeis(ctx: ContextoRelacionamento, fila: ExecucaoAutomacao[], agora: Date, assinanteId?: Id): Promise<number> {
  const cancelados: ExecucaoAutomacao[] = [];
  for (const i of fila) {
    if ((i.status !== 'programado' && i.status !== 'pendente') || (assinanteId && i.destinatarioId !== assinanteId)) continue;
    const motivo = motivoDeCancelamento(i, ctx, agora);
    if (motivo) cancelados.push({ ...i, status: 'cancelado', motivo, resultado: null, atualizadaEm: agora.toISOString() });
  }
  if (cancelados.length) await repo().salvarItensFila(cancelados);
  return cancelados.length;
}

/**
 * Depois de renovação ou pagamento confirmado, cancela na hora os avisos que deixaram de valer
 * (seção 15). Chamado pelo próprio fluxo de pagamento; não depende de permissão da equipe.
 */
export async function cancelarComunicacoesIncompativeis(assinanteId: Id, agora: Date = new Date()): Promise<number> {
  try {
    const ctx = await contexto();
    return await cancelarIncompativeis(ctx, await repo().listarFila(), agora, assinanteId);
  } catch {
    return 0; // O processamento seguinte reavalia cada item antes de sair.
  }
}

export interface FiltroFila {
  status?: StatusExecucao | null;
  canal?: CanalComunicacao | null;
  automacaoId?: Id | null;
  busca?: string;
}

export interface LinhaFila extends ExecucaoAutomacao {
  pessoa: string;
  numero: string;
}

export async function listarFila(op: Operador | null, filtro: FiltroFila = {}): Promise<LinhaFila[]> {
  exigir(op, 'automacoes', 'visualizar');
  const [fila, base] = await Promise.all([repo().listarFila(), carregarBaseAdministrativa()]);
  const pessoas = new Map(base.registros.map((r) => [r.assinante.id, r.assinante]));
  const termo = normalizar(filtro.busca ?? '');
  return fila
    .map((i) => ({ ...i, pessoa: pessoas.get(i.destinatarioId)?.nome ?? 'Fora da base', numero: pessoas.get(i.destinatarioId)?.numeroPublico ?? '' }))
    .filter((i) => (!filtro.status || i.status === filtro.status) && (!filtro.canal || i.canal === filtro.canal) && (!filtro.automacaoId || i.automacaoId === filtro.automacaoId) && (!termo || normalizar(i.pessoa).includes(termo) || i.numero.includes(termo)));
}

/* Automações (seções 12 a 16) */

export interface ResumoAutomacao {
  automacao: Automacao;
  modelo: ModeloMensagem | null;
  naFila: number;
  executadas: number;
  falhas: number;
  ultimo: ExecucaoAutomacao | null;
}

export async function listarAutomacoes(op: Operador | null): Promise<ResumoAutomacao[]> {
  exigir(op, 'automacoes', 'visualizar');
  const [automacoes, modelos, fila] = await Promise.all([repo().listarAutomacoes(), repo().listarModelos(), repo().listarFila()]);
  return automacoes
    .filter((a) => a.gatilho !== 'envio_avulso')
    .map((a) => {
      const itens = fila.filter((i) => i.automacaoId === a.id);
      return {
        automacao: a,
        modelo: modelos.find((m) => m.id === a.modeloId) ?? null,
        naFila: itens.filter((i) => i.status === 'programado' || i.status === 'pendente').length,
        executadas: itens.filter((i) => i.status === 'executado_simulacao').length,
        falhas: itens.filter((i) => i.status === 'falhou').length,
        ultimo: [...itens].sort((x, y) => y.atualizadaEm.localeCompare(x.atualizadaEm))[0] ?? null,
      };
    });
}

export async function obterAutomacao(op: Operador | null, id: Id) {
  exigir(op, 'automacoes', 'visualizar');
  const [automacoes, versoes] = await Promise.all([repo().listarAutomacoes(), repo().listarVersoesAutomacao(id)]);
  return { automacao: automacoes.find((a) => a.id === id) ?? null, versoes };
}

export function automacaoEmBranco(): Automacao {
  return {
    id: `aut-${Date.now().toString(36)}`,
    nome: '',
    descricao: '',
    objetivo: '',
    gatilho: 'assinatura_confirmada',
    prazoDias: null,
    segmentoId: null,
    canal: 'app',
    modeloId: '',
    atrasoHoras: 0,
    frequencia: 'uma_vez',
    horarioInicio: '08:00',
    horarioFim: '20:00',
    status: 'rascunho',
    responsavel: '',
    versao: 0,
    atualizadaEm: new Date().toISOString(),
    atualizadaPor: '',
    ativadaEm: null,
  };
}

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function problemasDaAutomacao(a: Automacao, modelos: ModeloMensagem[]): Array<{ campo: string; texto: string }> {
  const p: Array<{ campo: string; texto: string }> = [];
  if (!a.nome.trim()) p.push({ campo: 'nome', texto: 'Dê um nome à automação.' });
  if (!a.objetivo.trim()) p.push({ campo: 'objetivo', texto: 'Diga o objetivo da automação.' });
  if (!a.responsavel.trim()) p.push({ campo: 'responsavel', texto: 'Indique quem responde pela automação.' });
  const modelo = modelos.find((m) => m.id === a.modeloId);
  if (!modelo) p.push({ campo: 'modeloId', texto: 'Escolha o modelo de mensagem.' });
  else if (modelo.canal !== a.canal) p.push({ campo: 'modeloId', texto: 'O modelo escolhido é de outro canal.' });
  if (GATILHO[a.gatilho].usaPrazo && (a.prazoDias === null || !Number.isInteger(a.prazoDias) || Math.abs(a.prazoDias) > 90)) p.push({ campo: 'prazoDias', texto: 'Informe o prazo em dias, entre 90 antes e 90 depois do vencimento.' });
  if (a.gatilho === 'assinatura_expirada' && (a.prazoDias ?? 0) < 1) p.push({ campo: 'prazoDias', texto: 'Para assinatura expirada, o prazo é em dias depois do vencimento.' });
  if (!Number.isInteger(a.atrasoHoras) || a.atrasoHoras < 0 || a.atrasoHoras > 720) p.push({ campo: 'atrasoHoras', texto: 'O atraso vai de 0 a 720 horas.' });
  if (!HORA.test(a.horarioInicio) || !HORA.test(a.horarioFim) || a.horarioInicio >= a.horarioFim) p.push({ campo: 'horario', texto: 'O horário permitido precisa começar antes de terminar, no formato 08:00.' });
  return p;
}

/** Criar ou editar. Editar uma automação ativa exige também gerenciar (RN-16.10). */
export async function salvarAutomacao(op: Operador | null, entrada: Automacao, agora: Date = new Date()): Promise<Automacao> {
  const automacoes = await repo().listarAutomacoes();
  const existente = automacoes.find((a) => a.id === entrada.id);
  exigir(op, 'automacoes', existente ? 'editar' : 'criar');
  if (existente?.status === 'ativa') exigir(op, 'automacoes', 'gerenciar');
  if (existente?.status === 'arquivada') throw new ErroEditorial('Automação arquivada não é editada. Duplique para criar outra.');
  const modelos = await repo().listarModelos();
  const limpa: Automacao = { ...entrada, nome: entrada.nome.trim(), descricao: entrada.descricao.trim(), objetivo: entrada.objetivo.trim(), responsavel: entrada.responsavel.trim(), prazoDias: GATILHO[entrada.gatilho].usaPrazo ? entrada.prazoDias : null };
  const problemas = problemasDaAutomacao(limpa, modelos);
  if (problemas.length) throw new ErroEditorial('Revise a automação antes de salvar.', problemas);
  const salva: Automacao = { ...limpa, status: existente?.status ?? 'rascunho', ativadaEm: existente?.ativadaEm ?? null, versao: (existente?.versao ?? 0) + 1, atualizadaEm: agora.toISOString(), atualizadaPor: op.autor.nome };
  await repo().salvarAutomacao(salva, op.autor.nome);
  await registrarOperacao(op, 'automacoes', existente ? 'editar' : 'criar', { tipo: 'automacao', id: salva.id, rotulo: salva.nome }, `Versão ${salva.versao}`);
  return salva;
}

export type AcaoAutomacao = 'ativar' | 'pausar' | 'desativar' | 'arquivar';
export const ACOES_AUTOMACAO: Record<AcaoAutomacao, { rotulo: string; de: Automacao['status'][] }> = {
  ativar: { rotulo: 'Ativar', de: ['rascunho', 'pausada', 'desativada'] },
  pausar: { rotulo: 'Pausar', de: ['ativa'] },
  desativar: { rotulo: 'Desativar', de: ['ativa', 'pausada', 'rascunho'] },
  arquivar: { rotulo: 'Arquivar', de: ['rascunho', 'pausada', 'desativada'] },
};

export async function alterarStatusAutomacao(op: Operador | null, id: Id, acao: AcaoAutomacao, agora: Date = new Date()): Promise<Automacao> {
  exigir(op, 'automacoes', 'gerenciar');
  const [automacoes, modelos, canais] = await Promise.all([repo().listarAutomacoes(), repo().listarModelos(), repo().listarCanais()]);
  const a = automacoes.find((x) => x.id === id);
  if (!a) throw new ErroEditorial('Esta automação não existe mais.');
  if (!ACOES_AUTOMACAO[acao].de.includes(a.status)) throw new ErroEditorial('Esta mudança não vale para a situação atual da automação.');
  if (acao === 'ativar') {
    const faltas = problemasDaAutomacao(a, modelos);
    if (GATILHO[a.gatilho].fonte === 'fase2') faltas.push({ campo: 'gatilho', texto: 'Este gatilho depende do servidor da Fase 2. A automação fica preparada, mas não pode ser ativada agora.' });
    if (modelos.find((m) => m.id === a.modeloId)?.status !== 'ativo') faltas.push({ campo: 'modeloId', texto: 'Ative o modelo de mensagem antes.' });
    if (canais.find((c) => c.id === a.canal)?.status === 'inativo') faltas.push({ campo: 'canal', texto: 'O canal está desativado.' });
    if (a.gatilho === 'envio_avulso' && (!a.programadaPara || a.programadaPara < agora.toISOString())) faltas.push({ campo: 'programadaPara', texto: 'Escolha uma data e hora futuras para o envio.' });
    if (faltas.length) throw new ErroEditorial('A automação ainda não pode ser ativada.', faltas);
  }
  const status = { ativar: 'ativa', pausar: 'pausada', desativar: 'desativada', arquivar: 'arquivada' }[acao] as Automacao['status'];
  // Ativar vale daqui para a frente: eventos de antes (ou da pausa) não disparam (RN-16.9).
  const salva: Automacao = { ...a, status, ativadaEm: acao === 'ativar' ? agora.toISOString() : a.ativadaEm, versao: a.versao + 1, atualizadaEm: agora.toISOString(), atualizadaPor: op.autor.nome };
  await repo().salvarAutomacao(salva, op.autor.nome);
  if (acao === 'desativar' || acao === 'arquivar') {
    const abertos = (await repo().listarFila()).filter((i) => i.automacaoId === id && (i.status === 'programado' || i.status === 'pendente'));
    await repo().salvarItensFila(abertos.map((i) => ({ ...i, status: 'cancelado' as const, motivo: 'A automação foi desativada antes do envio.', resultado: null, atualizadaEm: agora.toISOString() })));
  }
  await registrarOperacao(op, 'automacoes', 'gerenciar', { tipo: 'automacao', id, rotulo: a.nome }, ACOES_AUTOMACAO[acao].rotulo);
  return salva;
}

export async function duplicarAutomacao(op: Operador | null, id: Id, agora: Date = new Date()): Promise<Automacao> {
  exigir(op, 'automacoes', 'criar');
  const a = (await repo().listarAutomacoes()).find((x) => x.id === id);
  if (!a) throw new ErroEditorial('Esta automação não existe mais.');
  const copia: Automacao = { ...a, id: `aut-${agora.getTime().toString(36)}`, nome: `Cópia de ${a.nome}`, status: 'rascunho', ativadaEm: null, versao: 1, atualizadaEm: agora.toISOString(), atualizadaPor: op.autor.nome, responsavel: a.responsavel };
  await repo().salvarAutomacao(copia, op.autor.nome);
  await registrarOperacao(op, 'automacoes', 'criar', { tipo: 'automacao', id: copia.id, rotulo: copia.nome }, `Duplicada de ${a.nome}`);
  return copia;
}

/** Quem a automação alcançaria e quem recusa pelo canal (seção 19), antes de qualquer execução. */
export async function composicaoDoPublico(op: Operador | null, a: Pick<Automacao, 'gatilho' | 'segmentoId' | 'canal' | 'natureza'>, agora: Date = new Date()) {
  exigir(op, 'automacoes', 'visualizar');
  const ctx = await contexto();
  const pessoas = a.segmentoId ? filtrarRegistros(ctx.base, { segmentoId: a.segmentoId }, agora) : ctx.base.registros;
  const natureza: NaturezaComunicacao = naturezaDa({ gatilho: a.gatilho, natureza: a.natureza ?? null });
  const lista = pessoas.map((r) => ({ nome: r.assinante.nome, numero: r.assinante.numeroPublico, recusa: permitidoPelaPessoa(natureza, GATILHO[a.gatilho].categoria, a.canal, ctx.preferencias.get(r.assinante.id), r.aceitaComunicacoes) }));
  return { total: lista.length, permitem: lista.filter((p) => !p.recusa).length, recusam: lista.filter((p) => p.recusa).length, pessoas: lista };
}

/* Modelos de mensagem (seção 18) */

export async function listarModelos(op: Operador | null) {
  exigir(op, 'automacoes', 'visualizar');
  const [modelos, automacoes] = await Promise.all([repo().listarModelos(), repo().listarAutomacoes()]);
  return modelos.map((m) => ({ modelo: m, usadoPor: automacoes.filter((a) => a.modeloId === m.id && a.status !== 'arquivada').map((a) => ({ id: a.id, nome: a.nome, status: a.status })) }));
}

export async function obterModelo(op: Operador | null, id: Id) {
  exigir(op, 'automacoes', 'visualizar');
  const [modelos, versoes] = await Promise.all([repo().listarModelos(), repo().listarVersoesModelo(id)]);
  return { modelo: modelos.find((m) => m.id === id) ?? null, versoes };
}

export const modeloEmBranco = (canal: CanalComunicacao = 'app'): ModeloMensagem => ({ id: `mod-${Date.now().toString(36)}`, nome: '', categoria: 'boas_vindas', canal, titulo: '', texto: '', status: 'rascunho', versao: 0, atualizadoEm: new Date().toISOString(), atualizadoPor: '' });

export async function salvarModelo(op: Operador | null, entrada: ModeloMensagem, agora: Date = new Date()): Promise<ModeloMensagem> {
  const [modelos, automacoes] = await Promise.all([repo().listarModelos(), repo().listarAutomacoes()]);
  const existente = modelos.find((m) => m.id === entrada.id);
  exigir(op, 'automacoes', existente ? 'editar' : 'criar');
  // Texto em uso por automação ativa só muda com gerenciar: a mensagem que sai é aprovada.
  if (existente && automacoes.some((a) => a.modeloId === existente.id && a.status === 'ativa')) exigir(op, 'automacoes', 'gerenciar');
  if (existente?.status === 'arquivado') throw new ErroEditorial('Modelo arquivado não é editado.');
  const limpo: ModeloMensagem = {
    ...entrada,
    nome: entrada.nome.trim(),
    titulo: entrada.canal === 'whatsapp' ? '' : entrada.titulo.trim(),
    texto: entrada.texto.trim(),
    meta: entrada.canal === 'whatsapp' ? metaDoModelo(entrada) : undefined,
  };
  if (existente && existente.canal !== limpo.canal && automacoes.some((a) => a.modeloId === existente.id && a.status !== 'arquivada')) throw new ErroEditorial('O modelo está em uso: o canal não pode mudar.');
  const problemas = [...validarModelo(limpo), ...(limpo.canal === 'whatsapp' ? validarModeloMeta(limpo) : [])];
  if (problemas.length) throw new ErroEditorial('Revise o modelo antes de salvar.', problemas);
  const salvo: ModeloMensagem = { ...limpo, status: existente?.status ?? 'rascunho', versao: (existente?.versao ?? 0) + 1, atualizadoEm: agora.toISOString(), atualizadoPor: op.autor.nome };
  await repo().salvarModelo(salvo, op.autor.nome);
  await registrarOperacao(op, 'automacoes', existente ? 'editar' : 'criar', { tipo: 'modelo', id: salvo.id, rotulo: salvo.nome }, `Versão ${salvo.versao}`);
  return salvo;
}

export type AcaoModelo = 'ativar' | 'desativar' | 'arquivar';

export async function alterarStatusModelo(op: Operador | null, id: Id, acao: AcaoModelo, agora: Date = new Date()): Promise<ModeloMensagem> {
  exigir(op, 'automacoes', 'gerenciar');
  const [modelos, automacoes] = await Promise.all([repo().listarModelos(), repo().listarAutomacoes()]);
  const m = modelos.find((x) => x.id === id);
  if (!m) throw new ErroEditorial('Este modelo não existe mais.');
  if (m.status === 'arquivado') throw new ErroEditorial('Modelo arquivado não muda de situação.');
  if (acao === 'ativar' && validarModelo(m).length) throw new ErroEditorial('Revise o modelo antes de ativar.', validarModelo(m));
  const emUso = automacoes.filter((a) => a.modeloId === id && (a.status === 'ativa' || a.status === 'pausada'));
  if (acao !== 'ativar' && emUso.length) throw new ErroEditorial(`O modelo está em uso por: ${emUso.map((a) => a.nome).join(', ')}. Troque o modelo ou desative essas automações antes.`);
  const status = { ativar: 'ativo', desativar: 'inativo', arquivar: 'arquivado' }[acao] as ModeloMensagem['status'];
  const salvo: ModeloMensagem = { ...m, status, versao: m.versao + 1, atualizadoEm: agora.toISOString(), atualizadoPor: op.autor.nome };
  await repo().salvarModelo(salvo, op.autor.nome);
  await registrarOperacao(op, 'automacoes', 'gerenciar', { tipo: 'modelo', id, rotulo: m.nome }, { ativar: 'Ativar', desativar: 'Desativar', arquivar: 'Arquivar' }[acao]);
  return salvo;
}

/* Canais (seção 17) */

export async function salvarCanal(op: Operador | null, entrada: ConfiguracaoCanal, agora: Date = new Date()): Promise<ConfiguracaoCanal> {
  exigir(op, 'marketing', 'editar');
  const faltas: Array<{ campo: string; texto: string }> = [];
  if (entrada.id !== 'app' && entrada.status === 'ativo') faltas.push({ campo: 'status', texto: 'Sem provedor conectado na Fase 1: este canal fica em simulação ou desativado.' });
  if (!entrada.remetente.trim()) faltas.push({ campo: 'remetente', texto: 'Diga como a mensagem se identifica.' });
  if (!HORA.test(entrada.horarioInicio) || !HORA.test(entrada.horarioFim) || entrada.horarioInicio >= entrada.horarioFim) faltas.push({ campo: 'horario', texto: 'O horário permitido precisa começar antes de terminar, no formato 08:00.' });
  if (!Number.isInteger(entrada.limiteDiario) || entrada.limiteDiario < 1 || entrada.limiteDiario > 10) faltas.push({ campo: 'limiteDiario', texto: 'O limite diário vai de 1 a 10.' });
  if (!Number.isInteger(entrada.maxTentativas) || entrada.maxTentativas < 1 || entrada.maxTentativas > 5) faltas.push({ campo: 'maxTentativas', texto: 'As tentativas vão de 1 a 5.' });
  if (!Number.isInteger(entrada.intervaloMinutos) || entrada.intervaloMinutos < 5 || entrada.intervaloMinutos > 1440) faltas.push({ campo: 'intervaloMinutos', texto: 'O intervalo vai de 5 a 1.440 minutos.' });
  if (faltas.length) throw new ErroEditorial('Revise o canal antes de salvar.', faltas);
  const salvo: ConfiguracaoCanal = { ...entrada, remetente: entrada.remetente.trim(), atualizadoEm: agora.toISOString(), atualizadoPor: op.autor.nome };
  await repo().salvarCanal(salvo);
  await registrarOperacao(op, 'marketing', 'editar', { tipo: 'canal', id: salvo.id, rotulo: salvo.nome }, `Situação: ${salvo.status}; ${salvo.horarioInicio} às ${salvo.horarioFim}; limite ${salvo.limiteDiario} por dia`);
  return salvo;
}

/* Comunicações (B36): canais, preferências e consentimentos (seções 17 e 21) */

export async function obterPainelComunicacoes(op: Operador | null) {
  exigir(op, 'marketing', 'visualizar');
  const ctx = await contexto();
  const [fila, consentimentos] = await Promise.all([repo().listarFila(), repo().listarConsentimentos()]);
  const conta = (s: StatusExecucao) => fila.filter((i) => i.status === s).length;
  const preferencias = CATEGORIAS_NOTIFICACAO.map((c) => ({
    categoria: c,
    porCanal: Object.fromEntries(CANAIS.map((k) => [k.id, ctx.base.registros.filter((r) => (c.comercial ? r.aceitaComunicacoes : true) && normalizarNotificacoes(ctx.preferencias.get(r.assinante.id) ?? {})[c.id]?.[k.id]).length])) as Record<CanalComunicacao, number>,
  }));
  return {
    /** Cada número é a contagem da lista de destino, com o mesmo filtro. */
    indicadores: [
      { chave: 'ativas', titulo: 'Automações ativas', valor: ctx.automacoes.filter((a) => a.status === 'ativa' && a.gatilho !== 'envio_avulso').length, para: '/admin/automacoes?status=ativa' },
      ...(['programado', 'pendente', 'executado_simulacao', 'falhou', 'ignorado', 'cancelado', 'duplicidade_impedida'] as const).map((s) => ({ chave: s, titulo: ROTULO_STATUS_EXECUCAO[s], valor: conta(s), para: `/admin/automacoes/fila?status=${s}` })),
    ],
    canais: ctx.canais.map((c) => ({ canal: c, executadas: fila.filter((i) => i.canal === c.id && i.status === 'executado_simulacao').length, falhas: fila.filter((i) => i.canal === c.id && i.status === 'falhou').length })),
    pessoas: ctx.base.registros.length,
    preferencias,
    consentimentos: consentimentos.slice(0, 50).map((r) => ({ ...r, numero: ctx.base.registros.find((x) => x.assinante.id === r.assinanteId)?.assinante.numeroPublico ?? '' })),
  };
}

/* Notificações avulsas (B35) */

export interface PedidoEnvioAvulso {
  titulo: string;
  texto: string;
  destino: string;
  segmentoId: Id | null;
  natureza: Extract<NaturezaComunicacao, 'operacional' | 'comercial'>;
  programadaPara: string;
}

export const DESTINOS_AVULSO = [
  { valor: '/app/hoje', texto: 'Hoje' },
  { valor: '/app/explorar', texto: 'Explorar' },
  { valor: '/app/espiritualidade', texto: 'Minha Espiritualidade' },
  { valor: '/app/escola', texto: 'Escola da Vida' },
  { valor: '/app/planos', texto: 'Planos' },
  { valor: '/ajuda', texto: 'Ajuda com o aplicativo' },
] as const;

/** Cria o aviso. Sem a ação "agendar", fica em rascunho até alguém com ela programar. */
export async function criarEnvioAvulso(op: Operador | null, p: PedidoEnvioAvulso, agora: Date = new Date()): Promise<Automacao> {
  exigir(op, 'notificacoes', 'criar');
  const faltas: Array<{ campo: string; texto: string }> = validarModelo({ nome: 'Envio avulso', canal: 'app', titulo: p.titulo, texto: p.texto }).map((f) => ({ campo: f.campo, texto: f.texto }));
  if (!DESTINOS_AVULSO.some((d) => d.valor === p.destino)) faltas.push({ campo: 'destino', texto: 'Escolha uma tela do aplicativo.' });
  if (!p.programadaPara || Number.isNaN(Date.parse(p.programadaPara)) || p.programadaPara < agora.toISOString()) faltas.push({ campo: 'programadaPara', texto: 'Escolha uma data e hora futuras.' });
  if (faltas.length) throw new ErroEditorial('Revise o aviso antes de salvar.', faltas);
  const id = agora.getTime().toString(36);
  const modelo: ModeloMensagem = { id: `mod-avulso-${id}`, nome: `Aviso: ${p.titulo.trim()}`, categoria: 'avulso', canal: 'app', titulo: p.titulo.trim(), texto: p.texto.trim(), status: 'ativo', versao: 1, atualizadoEm: agora.toISOString(), atualizadoPor: op.autor.nome };
  const agendar = pode(op.ctx, 'notificacoes', 'agendar');
  const automacao: Automacao = {
    ...automacaoEmBranco(),
    id: `avulso-${id}`,
    nome: p.titulo.trim(),
    descricao: p.natureza === 'comercial' ? 'Comunicação comercial: só chega a quem aceitou novidades e ofertas.' : 'Comunicado da conta, no aplicativo.',
    objetivo: 'Envio avulso pela equipe.',
    gatilho: 'envio_avulso',
    canal: 'app',
    modeloId: modelo.id,
    segmentoId: p.segmentoId,
    natureza: p.natureza,
    destino: p.destino,
    programadaPara: p.programadaPara,
    horarioInicio: '00:00',
    horarioFim: '23:59',
    responsavel: op.autor.nome,
    status: agendar ? 'ativa' : 'rascunho',
    ativadaEm: agendar ? agora.toISOString() : null,
    versao: 1,
    atualizadaEm: agora.toISOString(),
    atualizadaPor: op.autor.nome,
  };
  await repo().salvarModelo(modelo, op.autor.nome);
  await repo().salvarAutomacao(automacao, op.autor.nome);
  await registrarOperacao(op, 'notificacoes', agendar ? 'agendar' : 'criar', { tipo: 'notificacao', id: automacao.id, rotulo: automacao.nome }, agendar ? 'Aviso programado' : 'Aviso em rascunho, aguardando programação');
  return automacao;
}

export async function listarEnviosAvulsos(op: Operador | null) {
  exigir(op, 'notificacoes', 'visualizar');
  const [automacoes, modelos, fila] = await Promise.all([repo().listarAutomacoes(), repo().listarModelos(), repo().listarFila()]);
  return automacoes
    .filter((a) => a.gatilho === 'envio_avulso')
    .map((a) => {
      const itens = fila.filter((i) => i.automacaoId === a.id);
      return { automacao: a, modelo: modelos.find((m) => m.id === a.modeloId) ?? null, executadas: itens.filter((i) => i.status === 'executado_simulacao').length, ignoradas: itens.filter((i) => i.status === 'ignorado').length, naFila: itens.filter((i) => i.status === 'programado' || i.status === 'pendente').length };
    })
    .sort((a, b) => (b.automacao.programadaPara ?? '').localeCompare(a.automacao.programadaPara ?? ''));
}

export async function programarEnvioAvulso(op: Operador | null, id: Id, programar: boolean, agora: Date = new Date()): Promise<Automacao> {
  exigir(op, 'notificacoes', 'agendar');
  const a = (await repo().listarAutomacoes()).find((x) => x.id === id && x.gatilho === 'envio_avulso');
  if (!a) throw new ErroEditorial('Este aviso não existe mais.');
  if (programar && (!a.programadaPara || a.programadaPara < agora.toISOString())) throw new ErroEditorial('A data do aviso já passou. Crie um novo aviso.');
  const salva: Automacao = { ...a, status: programar ? 'ativa' : 'desativada', ativadaEm: programar ? agora.toISOString() : a.ativadaEm, versao: a.versao + 1, atualizadaEm: agora.toISOString(), atualizadaPor: op.autor.nome };
  await repo().salvarAutomacao(salva, op.autor.nome);
  if (!programar) {
    const abertos = (await repo().listarFila()).filter((i) => i.automacaoId === id && (i.status === 'programado' || i.status === 'pendente'));
    await repo().salvarItensFila(abertos.map((i) => ({ ...i, status: 'cancelado' as const, motivo: 'O aviso foi cancelado pela equipe.', resultado: null, atualizadaEm: agora.toISOString() })));
  }
  await registrarOperacao(op, 'notificacoes', 'agendar', { tipo: 'notificacao', id, rotulo: a.nome }, programar ? 'Aviso programado' : 'Aviso cancelado');
  return salva;
}

/* Diagnóstico do ADM Master (seção 22): só referências, nunca o texto das mensagens */

export async function diagnosticarComunicacoes(op: Operador | null, assinanteId: Id) {
  exigir(op, 'config_distribuicao', 'visualizar');
  const fila = (await repo().listarFila()).filter((i) => i.destinatarioId === assinanteId);
  return fila.map((i) => ({ id: i.id, automacao: i.automacaoNome, gatilho: GATILHO[i.evento.gatilho].nome, canal: i.canal, status: i.status, motivo: i.motivo, tentativas: i.tentativas, programadaPara: i.programadaPara, atualizadaEm: i.atualizadaEm }));
}



/** Opções do editor: segmentos do CRM, modelos e canais. */
export async function opcoesAutomacao(op: Operador | null) {
  exigir(op, 'automacoes', 'visualizar');
  const [base, modelos, canais] = await Promise.all([carregarBaseAdministrativa(), repo().listarModelos(), repo().listarCanais()]);
  return { segmentos: base.segmentos.map((s) => ({ id: s.id, nome: s.nome })), modelos, canais };
}

/** Segmentos para o público do aviso avulso. */
export async function opcoesEnvioAvulso(op: Operador | null) {
  exigir(op, 'notificacoes', 'visualizar');
  const base = await carregarBaseAdministrativa();
  return { segmentos: base.segmentos.map((s) => ({ id: s.id, nome: s.nome })) };
}
