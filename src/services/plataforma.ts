/**
 * Plataforma no ADM Master (PROMPT 14, seções 17, 22 a 24): configurações operacionais com
 * motivo e histórico, monitoramento só com o que existe de fato e pedidos de titulares. Módulos
 * `infraestrutura` e `integracoes`, não delegáveis. Nenhuma métrica de disponibilidade,
 * desempenho ou segurança é inventada.
 */
import { repositorios } from '@/adapters';
import { provedorDados } from '@/config/ambiente';
import { contarPendentes } from '@/storage/filaSincronizacao';
import type { ConfiguracaoOperacional, TipoOcorrenciaTecnica } from '@/types';
import { ErroEditorial } from '@/types/erros';
import { detalheSeguro } from '@/utils/auditoria';
import { filtrarEventos } from '@/utils/auditoria';
import { dataCivil } from '@/utils/formatacao';
import { somarDias } from '@/utils/datas';
import { listarEventos } from './auditoria';
import { obterConciliacao } from './financeiro';
import { exigir, registrarOperacao, type Operador } from './gestao';
import { obterConciliacaoSplit } from './split';

/* ---------- Configurações (seção 22) ---------- */

export const PARAMETROS_PLATAFORMA = [
  ['Nome do produto', '365 Todo Santo Dia'],
  ['Domínio', '365todosantodia.com.br'],
  ['Idioma', 'Português do Brasil (pt-BR)'],
  ['Fuso horário', 'America/Recife'],
  ['Moeda', 'Real (BRL), valores em centavos inteiros'],
  ['Versão do aplicativo', __VERSAO_APLICACAO__],
] as const;

export async function obterConfiguracoes(op: Operador | null) {
  exigir(op, 'infraestrutura', 'visualizar');
  const [config, historico] = await Promise.all([repositorios.governanca.obterConfiguracao(), repositorios.governanca.listarHistorico()]);
  return { config, historico: historico.filter((h) => h.alvo.tipo === 'configuracao') };
}

export { obterAvisoEquipe } from './avisoEquipe';

/** Período padrão da Central de Logs: filtro inicial quando nenhum período é escolhido. */
export async function periodoPadraoLogs(agora: Date = new Date()): Promise<{ de: string; dias: number }> {
  const { periodoPadraoLogsDias } = await repositorios.governanca.obterConfiguracao();
  return { de: somarDias(dataCivil(agora), -periodoPadraoLogsDias + 1), dias: periodoPadraoLogsDias };
}

export async function salvarConfiguracoes(op: Operador | null, m: Pick<ConfiguracaoOperacional, 'periodoPadraoLogsDias' | 'avisoEquipe'>, motivo: string, agora: Date = new Date()): Promise<ConfiguracaoOperacional> {
  exigir(op, 'infraestrutura', 'gerenciar');
  const faltas: Array<{ campo: string; texto: string }> = [];
  if (!Number.isInteger(m.periodoPadraoLogsDias) || m.periodoPadraoLogsDias < 1 || m.periodoPadraoLogsDias > 365) faltas.push({ campo: 'periodo', texto: 'Use de 1 a 365 dias.' });
  const aviso = m.avisoEquipe.trim();
  if (aviso.length > 200) faltas.push({ campo: 'aviso', texto: 'Use até 200 caracteres.' });
  if (aviso && !detalheSeguro(aviso)) faltas.push({ campo: 'aviso', texto: 'O aviso não pode conter senhas, tokens ou dados de cartão.' });
  if (motivo.trim().length < 10) faltas.push({ campo: 'motivo', texto: 'Explique o motivo em pelo menos 10 caracteres.' });
  if (faltas.length) throw new ErroEditorial('Revise os campos indicados.', faltas);
  const atual = await repositorios.governanca.obterConfiguracao();
  const mudou = [atual.periodoPadraoLogsDias !== m.periodoPadraoLogsDias ? `período padrão dos logs: ${atual.periodoPadraoLogsDias} para ${m.periodoPadraoLogsDias} dias` : '', atual.avisoEquipe !== aviso ? (aviso ? 'aviso da equipe alterado' : 'aviso da equipe removido') : ''].filter(Boolean);
  if (!mudou.length) throw new ErroEditorial('Nada foi alterado.', [{ campo: 'periodo', texto: 'Altere pelo menos um campo.' }]);
  const nova: ConfiguracaoOperacional = { periodoPadraoLogsDias: m.periodoPadraoLogsDias, avisoEquipe: aviso, atualizadoEm: agora.toISOString(), atualizadoPor: op.autor.nome };
  await repositorios.governanca.salvarConfiguracao(nova);
  await repositorios.governanca.registrarHistorico({ por: { id: op.autor.id, nome: op.autor.nome }, acao: 'configuracao_alterada', alvo: { tipo: 'configuracao', id: 'operacional', rotulo: 'Configurações operacionais' }, motivo: motivo.trim(), detalhe: mudou.join('; ') });
  await registrarOperacao(op, 'infraestrutura', 'editar', { tipo: 'configuracao', id: 'operacional', rotulo: 'Configurações operacionais' }, mudou.join('; '));
  return nova;
}

/* ---------- Monitoramento operacional (seção 17) ---------- */

const NOME_OCORRENCIA: Record<TipoOcorrenciaTecnica, string> = {
  falha_reproducao: 'Erros de reprodução',
  arquivo_indisponivel: 'Arquivos indisponíveis',
  falha_download: 'Falhas de download',
  acesso_fora_do_plano: 'Acessos fora do plano',
  falha_carregamento: 'Erros de carregamento',
  falha_salvamento_local: 'Falhas de salvamento local',
  armazenamento_indisponivel: 'Falhas de armazenamento',
};

export async function obterMonitoramento(op: Operador | null, agora: Date = new Date()) {
  exigir(op, 'infraestrutura', 'visualizar');
  const [ocorrencias, pendentes, fila, eventos, conciliacao, conciliacaoSplit] = await Promise.all([
    repositorios.diagnostico.listarTodas(),
    contarPendentes().catch(() => 0),
    repositorios.relacionamento.listarFila(),
    listarEventos(op, {}),
    obterConciliacao(op, null, agora),
    obterConciliacaoSplit(op, 'divergencia', agora),
  ]);
  const porTipo = (Object.keys(NOME_OCORRENCIA) as TipoOcorrenciaTecnica[]).map((t) => ({ tipo: t, nome: NOME_OCORRENCIA[t], quantidade: ocorrencias.filter((o) => o.tipo === t).length }));
  // O rótulo acompanha o modo real: não anuncia IndexedDB nem "simulado" quando os dados vêm do Supabase.
  const real = provedorDados === 'supabase';
  return {
    versao: __VERSAO_APLICACAO__,
    servicos: real
      ? [
          { nome: 'Autenticação', situacao: 'Supabase Auth, com sessão conferida no servidor' },
          { nome: 'Dados', situacao: 'Supabase Postgres, com RLS por permissão' },
          { nome: 'Pagamentos', situacao: 'Gateway em avaliação (Asaas em Sandbox até a homologação)' },
          { nome: 'Mensagens', situacao: 'Fila de automações; envio real só com credenciais, modelo aprovado e consentimento' },
          { nome: 'Arquivos', situacao: 'Bucket privado no Supabase Storage' },
        ]
      : [
          { nome: 'Autenticação', situacao: 'Simulada neste aparelho' },
          { nome: 'Dados', situacao: 'Base local do navegador (IndexedDB)' },
          { nome: 'Pagamentos', situacao: 'Provedor simulado, sem cobrança real' },
          { nome: 'Mensagens', situacao: 'Envio simulado, nada sai do aplicativo' },
          { nome: 'Arquivos', situacao: 'Amostras empacotadas com o aplicativo' },
        ],
    ocorrencias: porTipo,
    totalOcorrencias: ocorrencias.length,
    sincronizacaoPendente: pendentes,
    falhasAutomacao: fila.filter((i) => i.status === 'falhou').length,
    divergenciasFinanceiras: conciliacao.contagem.divergencia + conciliacao.contagem.ausente,
    divergenciasSplit: conciliacaoSplit.linhas.length,
    problemasPermissao: filtrarEventos(eventos, { resultado: 'negado' }).length,
    falhasRegistradas: filtrarEventos(eventos, { resultado: 'falha' }).length,
  };
}

/* ---------- Privacidade e LGPD (C28) ---------- */

export async function obterPrivacidade(op: Operador | null) {
  exigir(op, 'infraestrutura', 'visualizar');
  const [pedidos, base] = await Promise.all([repositorios.privacidade.listarSolicitacoesExclusao(), repositorios.administracao.carregarBase()]);
  const numero = new Map(base.registros.map((r) => [r.assinante.usuarioId, r.assinante.numeroPublico]));
  return {
    pedidos: pedidos.map((p) => ({ ...p, numero: numero.get(p.usuarioId) ?? 'Conta sem número' })).sort((a, b) => b.solicitacao.solicitadaEm.localeCompare(a.solicitacao.solicitadaEm)),
  };
}
