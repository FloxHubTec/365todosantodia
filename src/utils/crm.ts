/**
 * Regras do CRM (PROMPT 09, seções 11 a 16). Funções puras sobre a base administrativa:
 * a mesma filtragem alimenta a lista, os indicadores, os segmentos e as exportações, para que
 * um número nunca contradiga a lista que ele abre (RN-06.5).
 *
 * Nenhuma regra usa diário, humor, gratidão, metas, tarefas, anotações, crença ou saúde.
 */
import type { BaseAdministrativa, Chamado, CriteriosCRM, DataCivil, DataISO, RegistroCRM, SituacaoAssinatura } from '@/types';
import { PLANO_GRATIS } from './acessoInstitucional';
import { somarDias } from './datas';
import { dataCivil } from './formatacao';
import { normalizar } from './texto';

export type { BaseAdministrativa, RegistroCRM } from '@/types';

export const STATUS_CHAMADO_EM_ANDAMENTO = ['aberto', 'em_atendimento', 'aguardando_informacoes', 'encaminhado_floxhub', 'em_analise_tecnica', 'reaberto'] as const;
export const chamadoEmAndamento = (c: Chamado) => (STATUS_CHAMADO_EM_ANDAMENTO as readonly string[]).includes(c.status);

const DIA_MS = 86_400_000;

/** Dia civil em Recife. Data sem hora já é o próprio dia. */
const dia = (iso: DataISO): DataCivil => (iso.length === 10 ? iso : dataCivil(new Date(iso)));

/** Está ou esteve nos 3 dias grátis e ainda não contratou. Não conta como assinante pagante. */
export const noPeriodoGratis = (r: RegistroCRM) => r.assinatura?.planoId === PLANO_GRATIS;

/** Dias inteiros até o vencimento, pela data civil. Negativo quando já venceu. */
export function diasAte(iso: DataISO, agora: Date = new Date()): number {
  return Math.round((Date.parse(dia(iso)) - Date.parse(dataCivil(agora))) / DIA_MS);
}

/**
 * Data de contratação: primeira contratação registrada no histórico. Registros sem histórico
 * usam a data guardada nas condições contratadas. Aguardando pagamento ainda não é contratação.
 */
export function dataContratacao(base: Pick<BaseAdministrativa, 'eventos'>, r: RegistroCRM): DataISO | null {
  const primeira = base.eventos
    .filter((e) => e.assinanteId === r.assinante.id && e.tipo === 'contratacao')
    .map((e) => e.em)
    .sort()[0];
  if (primeira) return primeira;
  if (!r.assinatura || r.assinatura.situacao === 'pendente' || noPeriodoGratis(r)) return null;
  return r.assinatura.condicoes?.contratadaEm ?? r.assinatura.inicio;
}

/* Etiquetas calculadas (seção 16): derivadas de regras, nunca gravadas */

export type EtiquetaCalculada = 'novo_assinante' | 'renovacao_proxima' | 'renovacao_pendente' | 'atendimento_em_andamento' | 'assinatura_reativada' | 'contratacao_nao_concluida';

export const ETIQUETAS_CALCULADAS: Record<EtiquetaCalculada, { nome: string; regra: string }> = {
  novo_assinante: { nome: 'Novo assinante', regra: 'Primeira contratação nos últimos 30 dias.' },
  renovacao_proxima: { nome: 'Renovação próxima', regra: 'Assinatura ativa que vence em até 30 dias, sem renovação automática.' },
  renovacao_pendente: { nome: 'Renovação pendente', regra: 'Pagamento em atraso ou pagamento de renovação aguardando confirmação.' },
  atendimento_em_andamento: { nome: 'Atendimento em andamento', regra: 'Pedido de ajuda que ainda não foi resolvido nem encerrado.' },
  assinatura_reativada: { nome: 'Assinatura reativada', regra: 'Assinatura que voltou a valer depois de expirar ou ser cancelada.' },
  contratacao_nao_concluida: { nome: 'Contratação não concluída', regra: 'Conta que iniciou a contratação e ainda não teve o pagamento confirmado.' },
};

export const PREFIXO_CALCULADA = 'auto:';

export function etiquetasCalculadas(base: BaseAdministrativa, r: RegistroCRM, agora: Date = new Date()): EtiquetaCalculada[] {
  const a = r.assinatura;
  const resultado: EtiquetaCalculada[] = [];
  const contratacao = dataContratacao(base, r);
  if (contratacao && diasAte(contratacao, agora) >= -30) resultado.push('novo_assinante');
  if (a?.situacao === 'ativa' && !noPeriodoGratis(r) && !a.recorrente && !a.mudancaProgramada) {
    const dias = diasAte(a.vencimento, agora);
    if (dias >= 0 && dias <= 30) resultado.push('renovacao_proxima');
  }
  const renovacaoAguardando = base.pagamentos.some((p) => p.assinanteId === r.assinante.id && p.operacao === 'renovacao' && (p.situacao === 'aguardando' || p.situacao === 'processando'));
  if (a?.situacao === 'em_atraso' || renovacaoAguardando) resultado.push('renovacao_pendente');
  if (base.chamados.some((c) => c.assinanteId === r.assinante.id && chamadoEmAndamento(c))) resultado.push('atendimento_em_andamento');
  if (a?.reativadaEm) resultado.push('assinatura_reativada');
  if (a?.situacao === 'pendente') resultado.push('contratacao_nao_concluida');
  return resultado;
}

/** Etiquetas da pessoa: manuais ativas e calculadas, com nome e tipo. */
export function etiquetasDoRegistro(base: BaseAdministrativa, r: RegistroCRM, agora: Date = new Date()): Array<{ id: string; nome: string; tipo: 'manual' | 'calculada' }> {
  const manuais = base.atribuicoes
    .filter((at) => at.assinanteId === r.assinante.id)
    .flatMap((at) => {
      const e = base.etiquetas.find((x) => x.id === at.etiquetaId && x.ativa);
      return e ? [{ id: e.id, nome: e.nome, tipo: 'manual' as const }] : [];
    });
  const calculadas = etiquetasCalculadas(base, r, agora).map((id) => ({ id: `${PREFIXO_CALCULADA}${id}`, nome: ETIQUETAS_CALCULADAS[id].nome, tipo: 'calculada' as const }));
  return [...calculadas, ...manuais];
}

/* Busca (seção 12) */

const digitos = (s: string) => s.replace(/\D/g, '');

export interface OpcoesBusca {
  /** Identificador técnico só para quem tem autorização (ADM Master). */
  permitirIdTecnico?: boolean;
}

/**
 * Encontra por nome completo ou parte, primeiro nome, número do assinante com ou sem
 * formatação, e-mail, telefone com ou sem máscara, plano e código de transação. Ignora
 * acentos, maiúsculas e espaços extras.
 */
export function correspondeBusca(base: Pick<BaseAdministrativa, 'pagamentos'>, r: RegistroCRM, termo: string, opcoes: OpcoesBusca = {}): boolean {
  const t = normalizar(termo);
  if (!t) return true;
  const numeros = digitos(t);
  if (normalizar(r.assinante.nome).includes(t)) return true;
  if (r.email.toLowerCase().includes(t)) return true;
  if (r.plano && normalizar(r.plano.nome) === t) return true;
  if (numeros.length >= 4) {
    if (digitos(r.assinante.numeroPublico).includes(numeros)) return true;
    if (digitos(r.telefone).includes(numeros)) return true;
  }
  if (normalizar(r.assinante.numeroPublico) === t.replace(/\s/g, '')) return true;
  if (t.length >= 6 && base.pagamentos.some((p) => p.assinanteId === r.assinante.id && normalizar(p.codigo).includes(t.replace(/\s/g, '')))) return true;
  if (opcoes.permitirIdTecnico && t.length >= 8 && r.assinante.id.toLowerCase().includes(t)) return true;
  return false;
}

/* Filtros combináveis (seção 13) */

const naData = (iso: DataISO | null, de?: string, ate?: string) => {
  if (!de && !ate) return true;
  if (!iso) return false;
  const d = dia(iso);
  return (!de || d >= de) && (!ate || d <= ate);
};

function situacaoDe(r: RegistroCRM): SituacaoAssinatura | 'sem_assinatura' {
  return r.assinatura?.situacao ?? 'sem_assinatura';
}

function atendeSegmento(base: BaseAdministrativa, r: RegistroCRM, segmentoId: string, agora: Date, opcoes: OpcoesBusca, profundidade: number): boolean {
  const s = base.segmentos.find((x) => x.id === segmentoId);
  if (!s) return false;
  if (s.tipo === 'estatico') return s.membros.includes(r.assinante.id);
  // Segmento dentro de segmento não se repete indefinidamente.
  if (profundidade > 2) return false;
  return atende(base, r, s.criterios, agora, opcoes, profundidade + 1);
}

function atende(base: BaseAdministrativa, r: RegistroCRM, c: CriteriosCRM, agora: Date, opcoes: OpcoesBusca, profundidade = 0): boolean {
  const a = r.assinatura;
  const id = r.assinante.id;
  if (c.busca && !correspondeBusca(base, r, c.busca, opcoes)) return false;
  if (c.planoId && a?.planoId !== c.planoId) return false;
  if (c.situacao && situacaoDe(r) !== c.situacao) return false;
  // Quem está no período grátis só aparece como assinatura ativa quando o filtro pede esse plano.
  if ((c.situacao || c.venceEmDias !== undefined) && noPeriodoGratis(r) && c.planoId !== PLANO_GRATIS) return false;
  if (!naData(r.cadastradoEm, c.cadastroDe, c.cadastroAte)) return false;
  if ((c.contratacaoDe || c.contratacaoAte) && !naData(dataContratacao(base, r), c.contratacaoDe, c.contratacaoAte)) return false;
  if ((c.vencimentoDe || c.vencimentoAte) && !naData(a?.vencimento ?? null, c.vencimentoDe, c.vencimentoAte)) return false;
  if (c.venceEmDias !== undefined) {
    if (a?.situacao !== 'ativa') return false;
    const dias = diasAte(a.vencimento, agora);
    if (dias < 0 || dias > c.venceEmDias) return false;
  }
  if (c.acesso) {
    const dias = r.ultimoAcessoEm ? -diasAte(r.ultimoAcessoEm, agora) : Infinity;
    if (c.acesso === 'ultimos_7' && dias > 6) return false;
    if (c.acesso === 'ultimos_30' && dias > 29) return false;
    if (c.acesso === 'sem_acesso_30' && dias <= 29) return false;
  }
  if (c.renovacao === 'realizada' && !base.eventos.some((e) => e.assinanteId === id && e.tipo === 'renovacao')) return false;
  if (c.renovacao === 'pendente' && !etiquetasCalculadas(base, r, agora).some((e) => e === 'renovacao_pendente' || e === 'renovacao_proxima')) return false;
  if (c.cancelamento !== undefined && base.eventos.some((e) => e.assinanteId === id && e.tipo === 'cancelamento') !== c.cancelamento) return false;
  if (c.reativacao !== undefined && base.eventos.some((e) => e.assinanteId === id && e.tipo === 'reativacao') !== c.reativacao) return false;
  if (c.etiquetaId && !etiquetasDoRegistro(base, r, agora).some((e) => e.id === c.etiquetaId)) return false;
  if (c.atendimento) {
    const aberto = base.chamados.some((ch) => ch.assinanteId === id && chamadoEmAndamento(ch));
    if ((c.atendimento === 'em_andamento') !== aberto) return false;
  }
  if (c.comunicacoes && (c.comunicacoes === 'aceita') !== r.aceitaComunicacoes) return false;
  if (c.segmentoId && !atendeSegmento(base, r, c.segmentoId, agora, opcoes, profundidade)) return false;
  return true;
}

export function filtrarRegistros(base: BaseAdministrativa, criterios: CriteriosCRM, agora: Date = new Date(), opcoes: OpcoesBusca = {}): RegistroCRM[] {
  return base.registros.filter((r) => atende(base, r, criterios, agora, opcoes));
}

/* Ordenação e paginação (seção 11) */

export type CampoOrdemCRM = 'nome' | 'numero' | 'cadastro' | 'vencimento' | 'acesso';

export function ordenarRegistros(lista: RegistroCRM[], campo: CampoOrdemCRM, direcao: 'asc' | 'desc'): RegistroCRM[] {
  const valor = (r: RegistroCRM): string => {
    switch (campo) {
      case 'nome':
        return normalizar(r.assinante.nome);
      case 'numero':
        return r.assinante.numeroPublico;
      case 'cadastro':
        return r.cadastradoEm;
      case 'vencimento':
        return r.assinatura?.vencimento ?? '';
      case 'acesso':
        return r.ultimoAcessoEm ?? '';
    }
  };
  const fator = direcao === 'asc' ? 1 : -1;
  // Vazios sempre no fim, em qualquer direção, e desempate estável pelo nome.
  return [...lista].sort((a, b) => {
    const va = valor(a);
    const vb = valor(b);
    if (!va !== !vb) return va ? -1 : 1;
    return fator * va.localeCompare(vb, 'pt-BR') || a.assinante.nome.localeCompare(b.assinante.nome, 'pt-BR');
  });
}

/* Critérios na URL: o filtro sobrevive a voltar, recarregar e compartilhar (seção 8) */

const CHAVES_TEXTO = ['busca', 'planoId', 'situacao', 'cadastroDe', 'cadastroAte', 'contratacaoDe', 'contratacaoAte', 'vencimentoDe', 'vencimentoAte', 'acesso', 'renovacao', 'segmentoId', 'etiquetaId', 'atendimento', 'comunicacoes'] as const;
const VALORES: Partial<Record<(typeof CHAVES_TEXTO)[number], readonly string[]>> = {
  situacao: ['pendente', 'ativa', 'em_atraso', 'expirada', 'cancelada', 'suspensa', 'sem_assinatura'],
  acesso: ['ultimos_7', 'ultimos_30', 'sem_acesso_30'],
  renovacao: ['realizada', 'pendente'],
  atendimento: ['em_andamento', 'sem_chamado_aberto'],
  comunicacoes: ['aceita', 'nao_aceita'],
};
const JANELAS = [0, 7, 15, 30, 60, 90] as const;
const ehDataCivil = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

export function criteriosDaBusca(p: URLSearchParams): CriteriosCRM {
  const c: Record<string, unknown> = {};
  for (const chave of CHAVES_TEXTO) {
    const v = p.get(chave)?.trim();
    if (!v) continue;
    const permitidos = VALORES[chave];
    if (permitidos && !permitidos.includes(v)) continue;
    if (chave.endsWith('De') || chave.endsWith('Ate')) {
      if (ehDataCivil(v)) c[chave] = v;
      continue;
    }
    c[chave] = v;
  }
  const janela = Number(p.get('venceEmDias'));
  if (p.has('venceEmDias') && (JANELAS as readonly number[]).includes(janela)) c.venceEmDias = janela;
  for (const chave of ['cancelamento', 'reativacao'] as const) {
    const v = p.get(chave);
    if (v === 'sim') c[chave] = true;
    if (v === 'nao') c[chave] = false;
  }
  return c as CriteriosCRM;
}

export function criteriosNaBusca(c: CriteriosCRM, p: URLSearchParams = new URLSearchParams()): URLSearchParams {
  for (const [chave, v] of Object.entries(c)) {
    if (v === undefined || v === '') continue;
    if (typeof v === 'boolean') p.set(chave, v ? 'sim' : 'nao');
    else p.set(chave, String(v));
  }
  return p;
}

/** Quantidade de critérios em uso, sem contar a busca por texto. */
export const contarCriterios = (c: CriteriosCRM) => Object.entries(c).filter(([k, v]) => k !== 'busca' && v !== undefined && v !== '').length;

/** Fim do intervalo em dias a partir de hoje, em data civil. */
export const hojeMais = (dias: number, agora: Date = new Date()): DataCivil => somarDias(dataCivil(agora), dias);
