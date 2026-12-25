/** Distribuição real: decisão pura no cliente, persistência idempotente no banco. */
import type {
  ConfiguracaoDistribuicao,
  Conteudo,
  Distribuicao,
  ExecucaoDistribuicao,
} from '@/types';
import type { DistribuicaoRepository, OpcoesSimulacao } from '../contratos';
import { chaveDistribuicao, decidirDistribuicao, type EntradaMotor } from '@/utils/distribuicao';
import { ACESSO_INSTITUCIONAL } from '@/utils/acessoInstitucional';
import { clienteSupabase } from './cliente';
import { chamarServidor } from './servidor';
import { listarAdmin, listarPessoais, obterAdmin, obterPessoal, salvarAdmin, salvarPessoal, titularDe } from './auxiliares';
import { conteudosSupabase } from './catalogo';

async function planoDoTitular(assinanteId: string): Promise<string | null> {
  const { clienteSupabase } = await import('./auxiliares');
  const [{ data: assinante }, { data: assinatura }] = await Promise.all([
    clienteSupabase.from('assinantes').select('usuario_id').eq('id', assinanteId).maybeSingle(),
    clienteSupabase.from('assinaturas').select('plano_id').eq('assinante_id', assinanteId).order('criado_em', { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (!assinante) return null;
  const { data: usuario } = await clienteSupabase.from('usuarios').select('tipo, situacao').eq('id', assinante.usuario_id).maybeSingle();
  if (usuario?.situacao === 'ativo' && (usuario.tipo === 'master' || usuario.tipo === 'administrador')) return ACESSO_INSTITUCIONAL;
  return (assinatura?.plano_id as string | null) ?? null;
}

async function entrada(
  assinanteId: string,
  data: string,
  opcoes: OpcoesSimulacao,
): Promise<EntradaMotor> {
  const [conteudos, historico, calendario, configuracao, planoId] = await Promise.all([
    conteudosSupabase.listar({ incluirNaoPublicados: false }),
    distribuicaoSupabase.listarHistorico(assinanteId),
    distribuicaoSupabase.listarCalendario(),
    distribuicaoSupabase.obterConfiguracao(),
    opcoes.simular && opcoes.planoId !== undefined ? opcoes.planoId : planoDoTitular(assinanteId),
  ]);
  return {
    assinanteId,
    data,
    espaco: 'audio_do_dia',
    planoId,
    conteudos: conteudos as Conteudo[],
    historico: opcoes.simular ? [] : historico,
    calendario,
    configuracao: { modo: configuracao.modo, ordem: configuracao.ordem },
  };
}

/** Configuração vigente. Função própria porque o repositório é chamado por um proxy sem `this`. */
async function configuracaoAtual(): Promise<ConfiguracaoDistribuicao> {
  return (await obterAdmin<ConfiguracaoDistribuicao>('config_distribuicao', 'configuracao', 'principal')) ?? {
    versao: 1,
    modo: 'hibrido',
    ordem: 'mais_antigo',
    alertaDias: 14,
    horizonteDias: 30,
    alteradaEm: new Date().toISOString(),
    alteradaPor: 'sistema',
    motivo: null,
  };
}

/**
 * Guarda a entrega do dia sem substituir a que já exista. Não invalida as consultas, para a tela Hoje
 * não recarregar, e uma falha aqui não impede a pessoa de ouvir: a próxima abertura tenta de novo.
 */
async function registrarEntrega(distribuicao: Distribuicao): Promise<void> {
  try {
    await clienteSupabase.from('dados_pessoais').upsert({
      titular_id: await titularDe(distribuicao.assinanteId),
      colecao: 'distribuicoes',
      registro_id: chaveDistribuicao(distribuicao.assinanteId, distribuicao.data, distribuicao.espaco),
      dados: distribuicao as unknown as Record<string, unknown>,
      atualizado_em: new Date().toISOString(),
    }, { onConflict: 'titular_id,colecao,registro_id', ignoreDuplicates: true });
  } catch {
    // A entrega do áudio vale mais que o registro.
  }
}

export const distribuicaoSupabase: DistribuicaoRepository = {
  async obterAudioDoDia(assinanteId, data, opcoes = {}) {
    // A decisão começa a ser preparada junto com a consulta do registro do dia: esperar uma pela outra atrasava a tela Hoje.
    const preparada = entrada(assinanteId, data, opcoes);
    preparada.catch(() => undefined);
    const existente = opcoes.simular ? null : await obterPessoal<Distribuicao>('distribuicoes', assinanteId, chaveDistribuicao(assinanteId, data, 'audio_do_dia'));
    if (existente) return existente;
    const decisao = decidirDistribuicao(await preparada);
    const config = await configuracaoAtual();
    const distribuicao: Distribuicao = {
      assinanteId,
      data,
      espaco: 'audio_do_dia',
      conteudoId: decisao.conteudoId,
      regra: decisao.regra,
      criadaEm: new Date().toISOString(),
      midiaVersao: null,
      origem: 'acesso',
      configuracaoVersao: config.versao,
    };
    // Sem este registro o motor não sabe o que a pessoa já recebeu e entrega o mesmo áudio todos os dias.
    if (!opcoes.simular && distribuicao.conteudoId) await registrarEntrega(distribuicao);
    return distribuicao;
  },
  async distribuir(assinanteId, data) {
    const chave = chaveDistribuicao(assinanteId, data, 'audio_do_dia');
    const existente = await obterPessoal<Distribuicao>('distribuicoes', assinanteId, chave);
    if (existente) return { distribuicao: existente, criada: false };
    const decisao = decidirDistribuicao(await entrada(assinanteId, data, {}));
    const config = await configuracaoAtual();
    const distribuicao: Distribuicao = {
      assinanteId,
      data,
      espaco: 'audio_do_dia',
      conteudoId: decisao.conteudoId,
      regra: decisao.regra,
      criadaEm: new Date().toISOString(),
      midiaVersao: null,
      origem: 'processamento',
      configuracaoVersao: config.versao,
    };
    await salvarPessoal('distribuicoes', assinanteId, distribuicao, chave);
    return { distribuicao, criada: true };
  },
  async listarHistorico(assinanteId) {
    const itens = await listarPessoais<Distribuicao>('distribuicoes', assinanteId);
    return itens.sort((a, b) => b.data.localeCompare(a.data));
  },
  async listarTodas() {
    return listarAdmin<Distribuicao>('distribuicao', 'distribuicoes');
  },
  async listarAcervo() {
    return (await conteudosSupabase.listar({ incluirNaoPublicados: true })).filter((c) => c.statusEditorial !== 'arquivado');
  },
  // O painel grava a programação inteira em um único registro do módulo editorial.
  listarCalendario: async () => (await listarAdmin<EntradaMotor['calendario']>('editorial', 'calendario_audio')).at(-1) ?? [],
  async obterConfiguracao() {
    return (await obterAdmin<ConfiguracaoDistribuicao>('config_distribuicao', 'configuracao', 'principal')) ?? {
      versao: 1,
      modo: 'hibrido',
      ordem: 'mais_antigo',
      alertaDias: 14,
      horizonteDias: 30,
      alteradaEm: new Date().toISOString(),
      alteradaPor: 'sistema',
      motivo: null,
    };
  },
  async listarConfiguracoes() {
    const atual = await configuracaoAtual();
    const anteriores = await listarAdmin<ConfiguracaoDistribuicao>('config_distribuicao', 'versoes');
    return [atual, ...anteriores].sort((a, b) => b.versao - a.versao);
  },
  async salvarConfiguracao(configuracao) {
    await salvarAdmin('config_distribuicao', 'configuracao', { ...configuracao, id: 'principal' });
  },
  listarExecucoes: () => listarAdmin<ExecucaoDistribuicao>('distribuicao', 'execucoes'),
  registrarExecucao: (execucao) => chamarServidor<unknown>(clienteSupabase, '/api/escrita/conta', { operacao: 'colecao_salvar', dados: { modulo: 'distribuicao', colecao: 'execucoes', registro: execucao } }).then(() => undefined),
};

/** Resolve o titular quando precisarmos gravar no nome do assinante. */
export const titular = titularDe;
