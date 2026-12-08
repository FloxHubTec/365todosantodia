/**
 * Central de relatórios operacionais (PROMPT 09, seção 36). Cada relatório usa as mesmas
 * regras do dashboard e das listas, com título, período, data de referência, quantidade,
 * indicadores e tabela. Os financeiros (PROMPT 12) usam os mesmos cálculos da central financeira
 * e trazem o aviso de que são gerenciais, não contábeis nem fiscais.
 */
import { SITUACAO_ASSINATURA } from '@/features/assinaturas/situacao';
import type { ModuloChave, SituacaoAssinatura } from '@/types';
import { ErroAcesso } from '@/types/erros';
import { dataContratacao, filtrarRegistros, ordenarRegistros } from '@/utils/crm';
import { gerarCsvTabela } from '@/utils/csv';
import { ATIVIDADES, type TipoAtividade } from '@/utils/engajamento';
import { formatarData, formatarDataHora, formatarNumero, formatarPercentual } from '@/utils/formatacao';
import { criteriosDoFiltro, eventosNoPeriodo, listarCancelamentos, resumirRenovacoes, type FiltroPainel } from '@/utils/indicadores';
import { CATEGORIA_CHAMADO, calcularMetricasSuporte, formatarDuracaoHoras, STATUS_CHAMADO } from '@/utils/suporte';
import { noPeriodo } from '@/utils/periodos';
import { gerarTabelaFinanceira, RELATORIOS_FINANCEIROS, type TipoRelatorioFinanceiro } from './financeiro';
import { carregarBaseAdministrativa, exigir, obterEngajamento, registrarOperacao, type Operador } from './gestao';
import { gerarTabelaSplit, RELATORIOS_SPLIT, type TipoRelatorioSplit } from './split';

export type TipoRelatorioOperacional = 'base' | 'ativas' | 'expiradas' | 'vencimentos' | 'novos' | 'renovacoes' | 'cancelamentos' | 'reativacoes' | 'planos' | 'engajamento' | 'atendimento';
export type TipoRelatorio = TipoRelatorioOperacional | TipoRelatorioFinanceiro | TipoRelatorioSplit;

export interface DefinicaoRelatorio {
  titulo: string;
  descricao: string;
  /** Evento no período ou posição na data de referência. */
  tipo: 'posicao' | 'evento';
  /** Permissão adicional, além de `relatorios:visualizar`. */
  exige?: ModuloChave;
  /** Financeiros e do split filtram só por período (PROMPT 12, seção 18; PROMPT 13, seção 25). */
  grupo: 'operacional' | 'financeiro' | 'split';
}

export const RELATORIOS: Record<TipoRelatorio, DefinicaoRelatorio> = {
  base: { titulo: 'Base de assinantes', descricao: 'Todas as contas de pessoas, com a situação da assinatura de cada uma.', tipo: 'posicao', grupo: 'operacional' },
  ativas: { titulo: 'Assinaturas ativas', descricao: 'Assinaturas ativas hoje, com plano, versão contratada e vencimento.', tipo: 'posicao', grupo: 'operacional' },
  expiradas: { titulo: 'Assinaturas expiradas', descricao: 'Assinaturas que venceram e não foram renovadas.', tipo: 'posicao', grupo: 'operacional' },
  vencimentos: { titulo: 'Vencimentos dos próximos 30 dias', descricao: 'Assinaturas ativas que vencem nos próximos 30 dias.', tipo: 'posicao', grupo: 'operacional' },
  novos: { titulo: 'Novos assinantes', descricao: 'Pessoas cuja primeira contratação aconteceu no período.', tipo: 'evento', grupo: 'operacional' },
  renovacoes: { titulo: 'Renovações', descricao: 'Renovações registradas no período e taxa de renovação.', tipo: 'evento', grupo: 'operacional' },
  cancelamentos: { titulo: 'Cancelamentos', descricao: 'Pedidos de cancelamento do período, com motivo informado e situação do acesso.', tipo: 'evento', grupo: 'operacional' },
  reativacoes: { titulo: 'Reativações', descricao: 'Assinaturas que voltaram a valer no período.', tipo: 'evento', grupo: 'operacional' },
  planos: { titulo: 'Distribuição por plano', descricao: 'Quantas assinaturas cada plano tem hoje, por situação.', tipo: 'posicao', grupo: 'operacional' },
  engajamento: { titulo: 'Engajamento autorizado', descricao: 'Conteúdos e jornadas iniciados e concluídos no período. Sem dados íntimos.', tipo: 'evento', grupo: 'operacional', exige: 'engajamento' },
  atendimento: { titulo: 'Atendimento', descricao: 'Pedidos de ajuda abertos no período, com categoria e situação.', tipo: 'evento', grupo: 'operacional', exige: 'suporte' },
  ...(Object.fromEntries(
    (Object.keys(RELATORIOS_FINANCEIROS) as TipoRelatorioFinanceiro[]).map((t) => [t, { titulo: RELATORIOS_FINANCEIROS[t].titulo, descricao: RELATORIOS_FINANCEIROS[t].descricao, tipo: t === 'fin_a_receber' ? 'posicao' : 'evento', exige: RELATORIOS_FINANCEIROS[t].modulo, grupo: 'financeiro' }]),
  ) as Record<TipoRelatorioFinanceiro, DefinicaoRelatorio>),
  ...(Object.fromEntries(
    (Object.keys(RELATORIOS_SPLIT) as TipoRelatorioSplit[]).map((t) => [t, { titulo: RELATORIOS_SPLIT[t].titulo, descricao: RELATORIOS_SPLIT[t].descricao, tipo: 'evento', exige: RELATORIOS_SPLIT[t].modulo, grupo: 'split' }]),
  ) as Record<TipoRelatorioSplit, DefinicaoRelatorio>),
};

export const ehFinanceiro = (t: TipoRelatorio): t is TipoRelatorioFinanceiro => t in RELATORIOS_FINANCEIROS;
export const ehSplit = (t: TipoRelatorio): t is TipoRelatorioSplit => t in RELATORIOS_SPLIT;

export interface ColunaRelatorio {
  chave: string;
  titulo: string;
  numero?: boolean;
}

export interface LinhaRelatorio {
  id: string;
  /** Para abrir a ficha da pessoa, quando a linha é de uma pessoa. */
  assinanteId: string | null;
  celulas: Record<string, string>;
}

export interface Relatorio {
  definicao: DefinicaoRelatorio;
  colunas: ColunaRelatorio[];
  linhas: LinhaRelatorio[];
  indicadores: Array<{ rotulo: string; valor: string }>;
  geradoEm: string;
  /** Aviso fixo dos relatórios financeiros: gerencial, não contábil nem fiscal. */
  aviso?: string;
}

const situacao = (s: SituacaoAssinatura | undefined) => (s ? SITUACAO_ASSINATURA[s].texto : 'Sem assinatura');

export async function gerarRelatorio(op: Operador | null, tipo: TipoRelatorio, filtro: FiltroPainel, agora: Date = new Date()): Promise<Relatorio> {
  exigir(op, 'relatorios', 'visualizar');
  const definicao = RELATORIOS[tipo];
  if (definicao.exige) exigir(op, definicao.exige, 'visualizar');
  if (ehFinanceiro(tipo)) {
    const tabela = await gerarTabelaFinanceira(op, tipo, filtro.periodo, agora);
    return { definicao, ...tabela, geradoEm: agora.toISOString() };
  }
  if (ehSplit(tipo)) {
    const tabela = await gerarTabelaSplit(op, tipo, filtro.periodo, agora);
    return { definicao, ...tabela, geradoEm: agora.toISOString() };
  }
  const base = await carregarBaseAdministrativa();
  const grupo = criteriosDoFiltro(filtro);
  const pessoas = (extra = {}) => ordenarRegistros(filtrarRegistros(base, { ...grupo, ...extra }, agora), 'nome', 'asc');
  const porId = new Map(base.registros.map((r) => [r.assinante.id, r]));
  const nomePlano = (id: string | null | undefined) => base.planos.find((p) => p.id === id)?.nome ?? 'Sem plano';
  const pessoaCols: ColunaRelatorio[] = [
    { chave: 'numero', titulo: 'Número' },
    { chave: 'nome', titulo: 'Nome' },
    { chave: 'plano', titulo: 'Plano' },
  ];
  const resultado = (colunas: ColunaRelatorio[], linhas: LinhaRelatorio[], indicadores: Relatorio['indicadores']): Relatorio => ({ definicao, colunas, linhas, indicadores, geradoEm: agora.toISOString() });

  switch (tipo) {
    case 'base':
    case 'ativas':
    case 'expiradas':
    case 'vencimentos': {
      const extra = tipo === 'ativas' ? { situacao: 'ativa' as const } : tipo === 'expiradas' ? { situacao: 'expirada' as const } : tipo === 'vencimentos' ? { venceEmDias: 30 as const } : {};
      const lista = pessoas(extra);
      const linhas = lista.map((r) => ({
        id: r.assinante.id,
        assinanteId: r.assinante.id,
        celulas: {
          numero: r.assinante.numeroPublico,
          nome: r.assinante.nome,
          plano: r.plano?.nome ?? 'Sem plano',
          versao: r.assinatura?.condicoes ? String(r.assinatura.condicoes.planoVersao) : '',
          situacao: situacao(r.assinatura?.situacao),
          cadastro: formatarData(r.cadastradoEm),
          vencimento: r.assinatura ? formatarData(r.assinatura.vencimento) : '',
          acesso: r.ultimoAcessoEm ? formatarDataHora(r.ultimoAcessoEm) : 'Sem registro',
        },
      }));
      const colunas: ColunaRelatorio[] =
        tipo === 'base'
          ? [...pessoaCols, { chave: 'situacao', titulo: 'Situação' }, { chave: 'cadastro', titulo: 'Cadastro' }, { chave: 'acesso', titulo: 'Último acesso' }]
          : [...pessoaCols, { chave: 'versao', titulo: 'Versão contratada', numero: true }, { chave: 'vencimento', titulo: 'Vencimento' }];
      const indicadores =
        tipo === 'base'
          ? [
              { rotulo: 'Contas', valor: formatarNumero(lista.length) },
              { rotulo: 'Com assinatura', valor: formatarNumero(lista.filter((r) => r.assinatura).length) },
              { rotulo: 'Sem assinatura', valor: formatarNumero(lista.filter((r) => !r.assinatura).length) },
            ]
          : [{ rotulo: 'Assinaturas', valor: formatarNumero(lista.length) }, ...base.planos.map((p) => ({ rotulo: p.nome, valor: formatarNumero(lista.filter((r) => r.assinatura?.planoId === p.id).length) }))];
      return resultado(colunas, linhas, indicadores);
    }
    case 'novos': {
      const lista = pessoas({ contratacaoDe: filtro.periodo.de, contratacaoAte: filtro.periodo.ate });
      return resultado(
        [...pessoaCols, { chave: 'contratacao', titulo: 'Primeira contratação' }, { chave: 'situacao', titulo: 'Situação hoje' }],
        lista.map((r) => ({ id: r.assinante.id, assinanteId: r.assinante.id, celulas: { numero: r.assinante.numeroPublico, nome: r.assinante.nome, plano: r.plano?.nome ?? 'Sem plano', contratacao: formatarData(dataContratacao(base, r) ?? r.cadastradoEm), situacao: situacao(r.assinatura?.situacao) } })),
        [{ rotulo: 'Novos assinantes', valor: formatarNumero(lista.length) }],
      );
    }
    case 'renovacoes':
    case 'reativacoes': {
      const eventos = eventosNoPeriodo(base, tipo === 'renovacoes' ? 'renovacao' : 'reativacao', filtro, agora);
      const linhas = eventos.map((e) => {
        const r = porId.get(e.assinanteId);
        return { id: e.id, assinanteId: e.assinanteId, celulas: { data: formatarData(e.em), numero: r?.assinante.numeroPublico ?? '', nome: r?.assinante.nome ?? 'Conta removida', plano: nomePlano(e.planoPara) } };
      });
      const indicadores = [{ rotulo: tipo === 'renovacoes' ? 'Renovações' : 'Reativações', valor: formatarNumero(eventos.length) }];
      if (tipo === 'renovacoes') {
        const { taxa } = resumirRenovacoes(base, filtro, agora);
        indicadores.push({ rotulo: 'Taxa de renovação', valor: taxa.valor === null ? 'Sem base no período' : `${formatarPercentual(taxa.valor)} (${taxa.numerador} de ${taxa.denominador})` });
      }
      return resultado([{ chave: 'data', titulo: 'Data' }, ...pessoaCols], linhas, indicadores);
    }
    case 'cancelamentos': {
      const lista = listarCancelamentos(base, filtro, agora);
      return resultado(
        [{ chave: 'data', titulo: 'Pedido em' }, ...pessoaCols, { chave: 'motivo', titulo: 'Motivo informado' }, { chave: 'acesso', titulo: 'Acesso' }, { chave: 'reativada', titulo: 'Reativação posterior' }],
        lista.map((l) => ({
          id: l.evento.id,
          assinanteId: l.registro.assinante.id,
          celulas: {
            data: formatarData(l.evento.em),
            numero: l.registro.assinante.numeroPublico,
            nome: l.registro.assinante.nome,
            plano: nomePlano(l.evento.planoDe),
            motivo: l.evento.motivo ?? 'Não informado',
            acesso: l.comAcesso ? (l.dataEfetiva ? `Até ${formatarData(l.dataEfetiva)}` : 'Com acesso') : 'Sem acesso',
            reativada: l.reativadaEm ? formatarData(l.reativadaEm) : 'Não',
          },
        })),
        [
          { rotulo: 'Cancelamentos', valor: formatarNumero(lista.length) },
          { rotulo: 'Com motivo informado', valor: formatarNumero(lista.filter((l) => l.evento.motivo).length) },
          { rotulo: 'Reativadas depois', valor: formatarNumero(lista.filter((l) => l.reativadaEm).length) },
        ],
      );
    }
    case 'planos': {
      const lista = pessoas();
      const SITUACOES: SituacaoAssinatura[] = ['ativa', 'em_atraso', 'pendente', 'cancelada', 'expirada', 'suspensa'];
      const linhas = base.planos.map((p) => {
        const doPlano = lista.filter((r) => r.assinatura?.planoId === p.id);
        return { id: p.id, assinanteId: null, celulas: { plano: p.nome, total: formatarNumero(doPlano.length), ...Object.fromEntries(SITUACOES.map((s) => [s, formatarNumero(doPlano.filter((r) => r.assinatura?.situacao === s).length)])) } };
      });
      return resultado(
        [{ chave: 'plano', titulo: 'Plano' }, { chave: 'total', titulo: 'Total', numero: true }, ...SITUACOES.map((s) => ({ chave: s, titulo: SITUACAO_ASSINATURA[s].texto, numero: true }))],
        linhas,
        [{ rotulo: 'Planos no catálogo', valor: formatarNumero(base.planos.length) }],
      );
    }
    case 'engajamento': {
      const { resumo } = await obterEngajamento(op, filtro, null, agora);
      const tipos = Object.keys(ATIVIDADES) as TipoAtividade[];
      return resultado(
        [{ chave: 'indicador', titulo: 'Indicador' }, { chave: 'quantidade', titulo: 'Quantidade', numero: true }, { chave: 'definicao', titulo: 'Como é contado' }],
        tipos.map((t) => ({ id: t, assinanteId: null, celulas: { indicador: ATIVIDADES[t].titulo, quantidade: formatarNumero(resumo.contagens[t]), definicao: ATIVIDADES[t].definicao } })),
        [{ rotulo: 'Pessoas com atividade no período', valor: formatarNumero(resumo.usuariosAtivos) }],
      );
    }
    case 'atendimento': {
      const doGrupo = new Set(pessoas().map((r) => r.assinante.id));
      const chamados = base.chamados.filter((c) => doGrupo.has(c.assinanteId) && noPeriodo(c.abertoEm, filtro.periodo));
      const m = calcularMetricasSuporte(base.chamados.filter((c) => doGrupo.has(c.assinanteId)), filtro.periodo);
      return resultado(
        [{ chave: 'numero', titulo: 'Pedido' }, { chave: 'assunto', titulo: 'Assunto' }, { chave: 'categoria', titulo: 'Categoria' }, { chave: 'situacao', titulo: 'Situação' }, { chave: 'aberto', titulo: 'Aberto em' }, { chave: 'resolvido', titulo: 'Resolvido em' }],
        chamados.map((c) => ({ id: c.id, assinanteId: c.assinanteId, celulas: { numero: c.numero, assunto: c.assunto, categoria: CATEGORIA_CHAMADO[c.categoria], situacao: STATUS_CHAMADO[c.status].texto, aberto: formatarDataHora(c.abertoEm), resolvido: c.resolvidoEm ? formatarDataHora(c.resolvidoEm) : '' } })),
        [
          { rotulo: 'Abertos no período', valor: formatarNumero(m.abertosNoPeriodo) },
          { rotulo: 'Resolvidos no período', valor: formatarNumero(m.resolvidosNoPeriodo) },
          { rotulo: 'Tempo médio de resolução', valor: m.tempoMedioResolucaoHoras === null ? 'Sem base no período' : `${formatarDuracaoHoras(m.tempoMedioResolucaoHoras)} (${m.baseTempoMedio} pedidos)` },
        ],
      );
    }
  }
}

/** CSV do relatório com as colunas mostradas na tela. A exportação é registrada. */
export async function exportarRelatorio(op: Operador | null, tipo: TipoRelatorio, relatorio: Relatorio, descricaoFiltros: string, colunasEscolhidas?: string[]): Promise<{ nome: string; conteudo: string }> {
  exigir(op, 'relatorios', 'exportar');
  const colunas = relatorio.colunas.filter((c) => !colunasEscolhidas || colunasEscolhidas.includes(c.chave));
  if (relatorio.linhas.length === 0 || colunas.length === 0) throw new ErroAcesso('dados_invalidos');
  const conteudo = gerarCsvTabela(
    colunas.map((c) => ({ chave: c.chave, titulo: c.titulo, valor: (l: LinhaRelatorio) => l.celulas[c.chave] ?? '' })),
    relatorio.linhas,
  );
  await registrarOperacao(op, 'relatorios', 'exportar', { tipo: 'relatorio', id: tipo, rotulo: relatorio.definicao.titulo }, `${relatorio.linhas.length} linhas; colunas: ${colunas.map((c) => c.titulo).join(', ')}; ${descricaoFiltros}`);
  return { nome: `relatorio-${tipo}-${relatorio.geradoEm.slice(0, 10)}.csv`, conteudo };
}

/** Impressão ou PDF pelo navegador: mesma permissão da exportação e mesmo registro (seção 18). */
export async function registrarImpressao(op: Operador | null, tipo: TipoRelatorio, relatorio: Relatorio, descricaoFiltros: string): Promise<void> {
  exigir(op, 'relatorios', 'exportar');
  await registrarOperacao(op, 'relatorios', 'exportar', { tipo: 'relatorio', id: tipo, rotulo: relatorio.definicao.titulo }, `Impressão ou PDF; ${relatorio.linhas.length} linhas; ${descricaoFiltros}`);
}
