/**
 * Regras do suporte técnico (PROMPT 09, seções 27 a 30). Fluxo de estados, nomes em
 * linguagem simples e métricas calculadas só a partir dos eventos registrados.
 * Sem prazo contratual (SLA): os prazos ficam para configuração futura (PD-134).
 */
import type { TomStatus } from '@/components/ui/SeloStatus';
import { MODULOS } from '@/config/modulos';
import type { CategoriaChamado, Chamado, InteracaoChamado, ModuloChave, MudancaChamado, NivelSuporte, PrioridadeChamado, StatusChamado, TipoOcorrenciaTecnica } from '@/types';
import { ErroAcesso } from '@/types/erros';
import { chamadoEmAndamento } from './crm';
import { noPeriodo, periodoDaBusca, type PeriodoCivil } from './periodos';

export const STATUS_CHAMADO: Record<StatusChamado, { texto: string; tom: TomStatus }> = {
  aberto: { texto: 'Aberto', tom: 'informacao' },
  em_atendimento: { texto: 'Em atendimento', tom: 'informacao' },
  aguardando_informacoes: { texto: 'Aguardando informações', tom: 'atencao' },
  encaminhado_floxhub: { texto: 'Encaminhado à FloxHub', tom: 'atencao' },
  em_analise_tecnica: { texto: 'Em análise técnica', tom: 'atencao' },
  resolvido: { texto: 'Resolvido', tom: 'sucesso' },
  encerrado: { texto: 'Encerrado', tom: 'neutro' },
  reaberto: { texto: 'Reaberto', tom: 'atencao' },
};

/** Para o assinante: sem nomes internos de equipe. */
export const STATUS_CHAMADO_ASSINANTE: Record<StatusChamado, string> = {
  aberto: 'Recebido',
  em_atendimento: 'Em atendimento',
  aguardando_informacoes: 'Esperando sua resposta',
  encaminhado_floxhub: 'Em análise pela equipe técnica',
  em_analise_tecnica: 'Em análise pela equipe técnica',
  resolvido: 'Resolvido',
  encerrado: 'Encerrado',
  reaberto: 'Reaberto',
};

export const CATEGORIA_CHAMADO: Record<CategoriaChamado, string> = {
  cadastro: 'Cadastro',
  login: 'Entrar na conta',
  recuperacao_acesso: 'Recuperar o acesso',
  assinatura: 'Assinatura',
  pagamento: 'Pagamento',
  audio: 'Áudio',
  video: 'Vídeo',
  ebook: 'E-book e leitura',
  diario: 'Meu Diário',
  planner: 'Meu Planner',
  downloads: 'Downloads',
  instalacao: 'Instalar no celular',
  acessibilidade: 'Acessibilidade',
  navegacao: 'Navegação no aplicativo',
  outros: 'Outro assunto',
};

export const PRIORIDADE_CHAMADO: Record<PrioridadeChamado, string> = { baixa: 'Baixa', normal: 'Normal', alta: 'Alta' };
/** Ocorrências técnicas registradas pelo aplicativo (seção 32), em linguagem da equipe. */
export const TIPO_OCORRENCIA: Record<TipoOcorrenciaTecnica, string> = {
  falha_reproducao: 'Falha ao reproduzir',
  arquivo_indisponivel: 'Arquivo indisponível',
  falha_download: 'Falha no download',
  acesso_fora_do_plano: 'Tentativa de abrir conteúdo de outro plano',
  falha_carregamento: 'Falha ao carregar',
  falha_salvamento_local: 'Falha ao salvar no aparelho',
  armazenamento_indisponivel: 'Armazenamento do aparelho indisponível',
};

export const NIVEL_SUPORTE: Record<NivelSuporte, string> = { primeiro_nivel: 'Atendimento 365', floxhub: 'Suporte tecnológico FloxHub' };

/**
 * Próximos estados permitidos. Encaminhar à FloxHub é uma ação própria (permissão
 * `suporte:encaminhar`); a análise técnica é só da FloxHub. Nada volta a "aberto".
 */
export const TRANSICOES: Record<StatusChamado, StatusChamado[]> = {
  aberto: ['em_atendimento', 'aguardando_informacoes', 'resolvido', 'encerrado'],
  em_atendimento: ['aguardando_informacoes', 'resolvido', 'encerrado'],
  aguardando_informacoes: ['em_atendimento', 'resolvido', 'encerrado'],
  encaminhado_floxhub: ['em_analise_tecnica', 'em_atendimento', 'resolvido'],
  em_analise_tecnica: ['em_atendimento', 'aguardando_informacoes', 'resolvido'],
  resolvido: ['encerrado', 'reaberto'],
  encerrado: ['reaberto'],
  reaberto: ['em_atendimento', 'aguardando_informacoes', 'resolvido', 'encerrado'],
};

/** Estados que só o suporte tecnológico FloxHub aplica. */
export const SO_FLOXHUB: StatusChamado[] = ['em_analise_tecnica'];
/** Pedidos que estão com a FloxHub agora. */
export const COM_FLOXHUB: StatusChamado[] = ['encaminhado_floxhub', 'em_analise_tecnica'];

export const podeEncaminhar = (c: Chamado) => c.nivel === 'primeiro_nivel' && chamadoEmAndamento(c);

export function transicaoPermitida(de: StatusChamado, para: StatusChamado, ehFloxhub: boolean): boolean {
  if (!TRANSICOES[de].includes(para)) return false;
  return ehFloxhub || !SO_FLOXHUB.includes(para);
}

function interacaoDaMudanca(m: MudancaChamado, em: string, extra: Partial<InteracaoChamado>): InteracaoChamado {
  return { id: crypto.randomUUID(), em, tipo: 'mensagem', autor: m.autor, texto: null, publica: true, ...extra };
}

/**
 * Aplica uma mudança ao chamado e devolve a nova versão, com a linha no histórico.
 * Pura: a mesma regra vale no adaptador simulado e no real, e o chamado nunca é editado no lugar.
 */
export function aplicarMudancaChamado(c: Chamado, m: MudancaChamado, em: string = new Date().toISOString()): Chamado {
  const ehEquipe = m.autor.papel !== 'assinante';
  const ehFloxhub = m.autor.papel === 'floxhub';
  const mudarStatus = (para: Chamado['status'], texto: string | null, publica = true): Chamado => ({
    ...c,
    status: para,
    resolvidoEm: para === 'resolvido' ? em : para === 'reaberto' ? null : c.resolvidoEm,
    encerradoEm: para === 'encerrado' ? em : para === 'reaberto' ? null : c.encerradoEm,
    historico: [...c.historico, interacaoDaMudanca(m, em, { tipo: 'status', statusDe: c.status, statusPara: para, texto, publica })],
  });
  switch (m.tipo) {
    case 'mensagem': {
      const texto = m.texto.trim();
      if (!texto) throw new ErroAcesso('dados_invalidos');
      const comMensagem = { ...c, historico: [...c.historico, interacaoDaMudanca(m, em, { tipo: 'mensagem', texto })] };
      // A resposta do assinante devolve o pedido para a fila de atendimento.
      if (!ehEquipe && c.status === 'aguardando_informacoes') {
        return { ...mudarStatus('em_atendimento', null), historico: [...comMensagem.historico, interacaoDaMudanca(m, em, { tipo: 'status', statusDe: c.status, statusPara: 'em_atendimento' })] };
      }
      return comMensagem;
    }
    case 'registro_tecnico': {
      // Só a FloxHub registra análise técnica; nunca aparece para a pessoa.
      if (!ehFloxhub || m.texto.trim().length < 5) throw new ErroAcesso('dados_invalidos');
      const nomes = { classificacao: 'Classificação', analise: 'Análise', evento: 'Evento técnico relacionado', correcao: 'Correção' } as const;
      return { ...c, historico: [...c.historico, interacaoDaMudanca(m, em, { tipo: 'registro_tecnico', texto: `${nomes[m.categoria]}: ${m.texto.trim()}`, publica: false })] };
    }
    case 'nota_interna':
      if (!ehEquipe || !m.texto.trim()) throw new ErroAcesso('dados_invalidos');
      return { ...c, historico: [...c.historico, interacaoDaMudanca(m, em, { tipo: 'nota_interna', texto: m.texto.trim(), publica: false })] };
    case 'status':
      if (!ehEquipe) {
        // O assinante só reabre o que foi resolvido ou encerrado.
        if (m.para !== 'reaberto' || !['resolvido', 'encerrado'].includes(c.status)) throw new ErroAcesso('sem_permissao');
        return mudarStatus('reaberto', m.texto?.trim() || null);
      }
      if (!transicaoPermitida(c.status, m.para, ehFloxhub)) throw new ErroAcesso('dados_invalidos');
      return mudarStatus(m.para, m.texto?.trim() || null);
    case 'atribuicao':
      if (!ehEquipe) throw new ErroAcesso('sem_permissao');
      return { ...c, responsavel: m.responsavel, historico: [...c.historico, interacaoDaMudanca(m, em, { tipo: 'atribuicao', texto: m.responsavel ? `Responsável: ${m.responsavel.nome}` : 'Sem responsável', publica: false })] };
    case 'encaminhamento':
      if (!ehEquipe || !podeEncaminhar(c) || m.texto.trim().length < 10) throw new ErroAcesso('dados_invalidos');
      return {
        ...c,
        status: 'encaminhado_floxhub',
        nivel: 'floxhub',
        historico: [...c.historico, interacaoDaMudanca(m, em, { tipo: 'encaminhamento', texto: m.texto.trim(), statusDe: c.status, statusPara: 'encaminhado_floxhub', publica: false })],
      };
    case 'prioridade':
      if (!ehEquipe) throw new ErroAcesso('sem_permissao');
      return { ...c, prioridade: m.prioridade, historico: [...c.historico, interacaoDaMudanca(m, em, { tipo: 'nota_interna', texto: `Prioridade alterada para ${m.prioridade}`, publica: false })] };
    case 'modulo':
      if (!ehEquipe) throw new ErroAcesso('sem_permissao');
      return {
        ...c,
        moduloAfetado: m.modulo,
        historico: [...c.historico, interacaoDaMudanca(m, em, { tipo: 'nota_interna', texto: m.modulo ? `Módulo afetado: ${MODULOS[m.modulo].nome}` : 'Módulo afetado removido', publica: false })],
      };
  }
}

/* Métricas do painel de atendimento (seção 30) */

export interface MetricasSuporte {
  porStatus: Record<StatusChamado, number>;
  emAndamento: number;
  resolvidosNoPeriodo: number;
  abertosNoPeriodo: number;
  /** Média em horas entre abertura e resolução dos resolvidos no período. Null sem base. */
  tempoMedioResolucaoHoras: number | null;
  baseTempoMedio: number;
  porCategoria: Array<{ categoria: CategoriaChamado; quantidade: number }>;
}

export function calcularMetricasSuporte(chamados: Chamado[], periodo: PeriodoCivil): MetricasSuporte {
  const porStatus = Object.fromEntries(Object.keys(STATUS_CHAMADO).map((s) => [s, 0])) as Record<StatusChamado, number>;
  for (const c of chamados) porStatus[c.status] += 1;
  const resolvidos = chamados.filter((c) => noPeriodo(c.resolvidoEm, periodo));
  const horas = resolvidos.map((c) => (Date.parse(c.resolvidoEm ?? c.abertoEm) - Date.parse(c.abertoEm)) / 3_600_000).filter((h) => h >= 0);
  const categorias = new Map<CategoriaChamado, number>();
  for (const c of chamados.filter((x) => noPeriodo(x.abertoEm, periodo))) categorias.set(c.categoria, (categorias.get(c.categoria) ?? 0) + 1);
  return {
    porStatus,
    emAndamento: chamados.filter(chamadoEmAndamento).length,
    resolvidosNoPeriodo: resolvidos.length,
    abertosNoPeriodo: chamados.filter((c) => noPeriodo(c.abertoEm, periodo)).length,
    tempoMedioResolucaoHoras: horas.length ? horas.reduce((a, b) => a + b, 0) / horas.length : null,
    baseTempoMedio: horas.length,
    porCategoria: [...categorias.entries()].map(([categoria, quantidade]) => ({ categoria, quantidade })).sort((a, b) => b.quantidade - a.quantidade),
  };
}

/** "1 dia e 4 horas", "5 horas", "menos de 1 hora". */
export function formatarDuracaoHoras(horas: number): string {
  if (horas < 1) return 'menos de 1 hora';
  const total = Math.round(horas);
  const dias = Math.floor(total / 24);
  const resto = total % 24;
  const h = resto === 1 ? '1 hora' : `${resto} horas`;
  if (dias === 0) return h;
  const d = dias === 1 ? '1 dia' : `${dias} dias`;
  return resto === 0 ? d : `${d} e ${h}`;
}

/** Filtros da lista de pedidos de ajuda, lidos da URL. */
export interface FiltroChamados {
  status?: StatusChamado;
  /** Em andamento, finalizados ou com a FloxHub (encaminhados e em análise técnica). */
  grupoStatus?: 'em_andamento' | 'finalizados' | 'com_floxhub';
  categoria?: CategoriaChamado;
  prioridade?: PrioridadeChamado;
  responsavelId?: string;
  assinanteId?: string;
  /** Módulo do painel classificado no atendimento (PD-170). */
  moduloAfetado?: ModuloChave;
  /** Administrador que registrou o pedido a pedido da pessoa (PD-170). */
  abertoPorId?: string;
  /** Só os resolvidos dentro do período. */
  resolvidos?: boolean;
  /** Só os abertos dentro do período. */
  abertos?: boolean;
  periodo?: PeriodoCivil;
}

const ehStatus = (v: string | null): v is StatusChamado => !!v && v in STATUS_CHAMADO;
const ehCategoria = (v: string | null): v is CategoriaChamado => !!v && v in CATEGORIA_CHAMADO;
const ehPrioridade = (v: string | null): v is PrioridadeChamado => !!v && v in PRIORIDADE_CHAMADO;

/** Lê os filtros da URL; valores desconhecidos são ignorados. O período só vale com "resolvidos" ou "abertos". */
export function filtroChamadosDaBusca(p: URLSearchParams, agora: Date = new Date()): FiltroChamados {
  const f: FiltroChamados = {};
  const status = p.get('status');
  const categoria = p.get('categoria');
  const prioridade = p.get('prioridade');
  const grupo = p.get('grupoStatus');
  if (ehStatus(status)) f.status = status;
  if (ehCategoria(categoria)) f.categoria = categoria;
  if (ehPrioridade(prioridade)) f.prioridade = prioridade;
  if (grupo === 'em_andamento' || grupo === 'finalizados' || grupo === 'com_floxhub') f.grupoStatus = grupo;
  if (p.get('responsavelId')) f.responsavelId = p.get('responsavelId') ?? undefined;
  if (p.get('assinanteId')) f.assinanteId = p.get('assinanteId') ?? undefined;
  const modulo = p.get('moduloAfetado');
  if (modulo && modulo in MODULOS) f.moduloAfetado = modulo as ModuloChave;
  if (p.get('abertoPorId')) f.abertoPorId = p.get('abertoPorId') ?? undefined;
  if (p.get('resolvidos') === 'sim') f.resolvidos = true;
  else if (p.get('abertos') === 'sim') f.abertos = true;
  if (f.resolvidos || f.abertos) f.periodo = periodoDaBusca(p, agora);
  return f;
}

export function filtrarChamados(chamados: Chamado[], f: FiltroChamados): Chamado[] {
  return chamados
    .filter((c) => !f.status || c.status === f.status)
    .filter((c) => !f.grupoStatus || (f.grupoStatus === 'com_floxhub' ? COM_FLOXHUB.includes(c.status) : (f.grupoStatus === 'em_andamento') === chamadoEmAndamento(c)))
    .filter((c) => !f.categoria || c.categoria === f.categoria)
    .filter((c) => !f.prioridade || c.prioridade === f.prioridade)
    .filter((c) => !f.responsavelId || (f.responsavelId === 'sem' ? c.responsavel === null : c.responsavel?.id === f.responsavelId))
    .filter((c) => !f.assinanteId || c.assinanteId === f.assinanteId)
    .filter((c) => !f.moduloAfetado || c.moduloAfetado === f.moduloAfetado)
    .filter((c) => !f.abertoPorId || (f.abertoPorId === 'sem' ? !c.abertoPor : c.abertoPor?.id === f.abertoPorId))
    .filter((c) => !f.periodo || (f.resolvidos ? noPeriodo(c.resolvidoEm, f.periodo) : f.abertos ? noPeriodo(c.abertoEm, f.periodo) : true))
    .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
}
