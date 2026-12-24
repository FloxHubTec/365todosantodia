/** Adaptadores administrativos reais. Dados de gestão ficam em `dados_administrativos`. */
import { PARAMETROS_ASAAS } from '@/config/financeiro';
import type {
  Acao,
  Administrador,
  Assinatura,
  BaseAdministrativa,
  Beneficiario,
  Chamado,
  Escopo,
  ModuloChave,
  PermissaoIndividual,
  ConfiguracaoGateway,
  EventoAssinatura,
  Funcao,
  HistoricoSplit,
  ItemVinculavel,
  OcorrenciaFinanceira,
  Pagamento,
  Plano,
  PlanoCatalogo,
  RegistroExterno,
  RegraSplit,
  Saque,
  SecaoDadosFinanceiros,
} from '@/types';
import { ErroAcesso, type MotivoErroAcesso } from '@/types/erros';
import type {
  AcessosRepository,
  AdministracaoRepository,
  AssinantesRepository,
  AssinaturasRepository,
  CobrancaPix,
  CrmRepository,
  FinanceiroRepository,
  GovernancaRepository,
  NotificacoesRepository,
  PagamentosRepository,
  PlanosRepository,
  PreviaCupom,
  PrivacidadeRepository,
  RelacionamentoRepository,
  SplitRepository,
  SuporteRepository,
} from '../contratos';
import { CAPACIDADES_GATEWAY } from '@/config/split';
import { clienteConsulta, invalidarConsultas } from '@/lib/consulta';
import { normalizarOperacao, type OperacaoGravada } from '@/utils/operacoesAdministrativas';
import { conferir, listarAdmin, obterAdmin, salvarAdmin, uuid } from './auxiliares';
import { conteudosSupabase } from './catalogo';
import { clienteSupabase } from './cliente';
import { chamarServidor } from './servidor';

interface DadosDoServidor {
  ocorrencias: OcorrenciaFinanceira[];
  registrosExternos: RegistroExterno[];
  ajustes: unknown[];
  analises: unknown[];
  cupons: unknown[];
  historico: unknown[];
  regras: RegraSplit[];
  beneficiarios: Beneficiario[];
  saques: Saque[];
  gateway: Record<string, unknown> | null;
  historicoSplit: HistoricoSplit[];
}

/**
 * Leitura financeira do servidor, por seção e em cache curto: duas telas que precisam
 * da mesma seção compartilham uma requisição só.
 */
function dadosDoServidor(secao?: SecaoDadosFinanceiros): Promise<DadosDoServidor> {
  return clienteConsulta.fetchQuery({
    queryKey: ['servidor-financeiro', secao ?? 'tudo'],
    queryFn: ({ signal }) => chamarServidor<DadosDoServidor>(clienteSupabase, `/api/financeiro/dados${secao ? `?secao=${secao}` : ''}`, undefined, signal),
  });
}

/** Escrita privilegiada de conta, planos, assinaturas, pagamentos, avisos e fila. */
async function escreverConta(operacao: string, dados: Record<string, unknown>): Promise<unknown> {
  const resposta = await chamarServidor<{ ok: boolean; resultado: unknown }>(clienteSupabase, '/api/escrita/conta', { operacao, dados });
  return resposta.resultado;
}

/** Coleções de gestão: o banco só aceita escrita direta do ADM Master, então a equipe grava pelo servidor. */
async function salvarColecao(modulo: string, colecao: string, registro: object): Promise<void> {
  await escreverConta('colecao_salvar', { modulo, colecao, registro: { ...registro, id: (registro as { id?: string }).id ?? uuid() } });
}

async function removerColecao(modulo: string, colecao: string, id: string): Promise<void> {
  await escreverConta('colecao_remover', { modulo, colecao, id });
}

/** Auditoria é gravada pelo servidor: a SPA não escreve em dados administrativos. */
async function registrarNoServidor(registro: Record<string, unknown>): Promise<void> {
  const { data } = await clienteSupabase.auth.getSession();
  // Entrada recusada não tem sessão: nada a enviar.
  if (!data.session) return;
  await chamarServidor(clienteSupabase, '/api/auditoria', registro);
}

function escreverNoServidor(recurso: string, dados: Record<string, unknown>): Promise<void> {
  return chamarServidor(clienteSupabase, '/api/financeiro/escrita', { recurso, dados });
}

const falha = <T>(motivo: MotivoErroAcesso = 'desconhecido'): Promise<T> => Promise.reject(new ErroAcesso(motivo));
const banco = () => clienteSupabase;

function planoDe(r: Record<string, unknown>): Plano {
  return {
    id: r.id as string,
    nome: r.nome as string,
    descricao: (r.descricao as string | null) ?? '',
    meses: Number(r.meses),
    precoCentavos: Number(r.preco_centavos),
    beneficios: (r.beneficios as string[] | null) ?? [],
    ativo: Boolean(r.ativo),
    ilustrativo: Boolean(r.ilustrativo),
    versao: Number(r.versao ?? 1),
    cobranca: ((r.cobranca as Plano['cobranca']) ?? 'recorrente') as Plano['cobranca'],
    metodos: ((r.metodos as Plano['metodos']) ?? ['pix', 'cartao']) as Plano['metodos'],
    parcelasMaximas: Number(r.parcelas_maximas ?? 1),
    renovacao: (r.renovacao as string | null) ?? null,
    arquivadoEm: (r.arquivado_em as string | null) ?? null,
    vigenteDesde: (r.vigente_desde as string | undefined) ?? undefined,
  } as unknown as Plano;
}

export function assinaturaDe(r: Record<string, unknown>): Assinatura {
  return {
    id: r.id as string,
    assinanteId: r.assinante_id as string,
    planoId: r.plano_id as string,
    situacao: r.situacao,
    inicio: r.inicio,
    vencimento: (r.vencimento as string | null) ?? null,
    recorrente: Boolean(r.recorrente),
    canceladaEm: (r.cancelada_em as string | null) ?? null,
    reativadaEm: (r.reativada_em as string | null) ?? null,
    // Período grátis e liberação pela equipe não têm compra: sem condições contratadas.
    condicoes: Number.isInteger((r.condicoes as { valorCentavos?: number } | null)?.valorCentavos) ? (r.condicoes as Assinatura['condicoes']) : null,
    mudancaProgramada: (r.mudanca_programada as Assinatura['mudancaProgramada']) ?? undefined,
    grupoConfirmadoEm: ((r.condicoes as { grupoConfirmadoEm?: string } | null)?.grupoConfirmadoEm) ?? null,
  } as unknown as Assinatura;
}

function pagamentoDe(r: Record<string, unknown>): Pagamento {
  return {
    id: r.id as string,
    codigo: r.codigo as string,
    assinanteId: r.assinante_id as string,
    operacao: r.operacao,
    condicoes: (r.condicoes as Pagamento['condicoes']) ?? {},
    metodo: r.metodo,
    parcelas: Number(r.parcelas ?? 1),
    valorCentavos: Number(r.valor_centavos),
    situacao: r.situacao,
    criadoEm: r.criado_em,
    atualizadoEm: r.atualizado_em,
    confirmadoEm: (r.confirmado_em as string | null) ?? null,
    expiraEm: (r.expira_em as string | null) ?? null,
    chaveIdempotencia: r.chave_idempotencia as string,
    cartaoFinal: (r.cartao_final as string | null) ?? null,
    motivoRecusa: (r.motivo_recusa as string | null) ?? null,
    reembolso: (r.reembolso as Pagamento['reembolso']) ?? null,
    idExterno: (r.id_externo as string | null) ?? null,
    // Estimativa pelas taxas da conta Asaas até o provedor informar a taxa real.
    parametrosVersao: PARAMETROS_ASAAS.versao,
  } as unknown as Pagamento;
}

function assinanteDe(r: Record<string, unknown>) {
  return {
    id: r.id as string,
    usuarioId: r.usuario_id as string,
    numeroPublico: r.numero_publico as `365-${string}`,
    nome: r.nome as string,
    fotoUrl: (r.foto_url as string | null) ?? null,
    dataIngresso: r.data_ingresso as string,
    cpfCnpj: (r.cpf_cnpj as string | null) ?? null,
  };
}


/**
 * Leitura de tabela inteira, por chave, em cache curto: governança e administração leem
 * as mesmas tabelas várias vezes na mesma navegação. Uma gravação invalida o cache.
 */
function linhas(tabela: string, coluna?: string, valor?: string): Promise<Array<Record<string, unknown>>> {
  return clienteConsulta.fetchQuery({
    queryKey: ['tabela', tabela, coluna ?? null, valor ?? null],
    queryFn: async () => {
      let consulta = banco().from(tabela).select('*');
      if (coluna && valor !== undefined) consulta = consulta.eq(coluna, valor);
      const { data, error } = await consulta;
      conferir([{ error }]);
      return (data ?? []) as unknown as Array<Record<string, unknown>>;
    },
  });
}

/** Funções reais com as permissões vinculadas, na forma do domínio. */
async function carregarFuncoes(): Promise<Funcao[]> {
  const [funcoes, vinculos, permissoes] = await Promise.all([
    linhas('funcoes'), linhas('funcao_permissoes'), linhas('permissoes'),
  ]);
  const permissaoPorId = new Map(permissoes.map((p) => [p.id as string, p]));
  return funcoes.map((f) => ({
    id: f.id as string,
    nome: f.nome as string,
    descricao: (f.descricao as string | null) ?? '',
    ativa: Boolean(f.ativa),
    permissoes: vinculos
      .filter((v) => v.funcao_id === f.id)
      .flatMap((v) => {
        const p = permissaoPorId.get(v.permissao_id as string);
        return p ? [{ modulo: p.modulo, acao: p.acao, escopo: p.escopo }] : [];
      }),
  })) as unknown as Funcao[];
}

/** Grava a função e refaz os vínculos de permissão. Só o Master consegue pela RLS. */
async function gravarFuncao(funcao: Funcao): Promise<void> {
  const id = funcao.id;
  const { error } = await banco().from('funcoes').upsert(
    { id, nome: funcao.nome, descricao: funcao.descricao, ativa: funcao.ativa },
    { onConflict: 'id' },
  );
  conferir([{ error }]);

  await banco().from('funcao_permissoes').delete().eq('funcao_id', id);
  for (const permissao of funcao.permissoes) {
    const { data: existente } = await banco()
      .from('permissoes')
      .select('id')
      .eq('modulo', permissao.modulo)
      .eq('acao', permissao.acao)
      .eq('escopo', permissao.escopo)
      .maybeSingle();
    let permissaoId = existente?.id as string | undefined;
    if (!permissaoId) {
      const { data: criada, error: erroCriacao } = await banco()
        .from('permissoes')
        .insert({ modulo: permissao.modulo, acao: permissao.acao, escopo: permissao.escopo })
        .select('id')
        .single();
      conferir([{ error: erroCriacao }]);
      permissaoId = criada?.id as string | undefined;
    }
    if (permissaoId) {
      await banco().from('funcao_permissoes').upsert(
        { funcao_id: id, permissao_id: permissaoId },
        { onConflict: 'funcao_id,permissao_id', ignoreDuplicates: true },
      );
    }
  }
  // Escrita direta nas tabelas de governança: as leituras em cache ficam antigas.
  invalidarConsultas();
}

export const assinantesSupabase: AssinantesRepository = {
  async listar(filtro, { pagina, tamanho }) {
    const [assinantes, usuarios, assinaturas, planos] = await Promise.all([
      linhas('assinantes'), linhas('usuarios'), linhas('assinaturas'), linhas('planos'),
    ]);
    const usuarioPor = new Map(usuarios.map((u) => [u.usuario_id as string ?? u.id as string, u]));
    const assinaturaPor = new Map(assinaturas.map((a) => [a.assinante_id as string, a]));
    const planoPor = new Map(planos.map((p) => [p.id as string, p]));
    const busca = (filtro.busca ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const itens = assinantes.flatMap((a) => {
      const usuario = usuarioPor.get(a.usuario_id as string);
      const linhaAssinatura = assinaturaPor.get(a.id as string);
      const assinatura = linhaAssinatura ? assinaturaDe(linhaAssinatura) : null;
      const planoLinha = assinatura ? planoPor.get(assinatura.planoId) : null;
      const email = (usuario?.email as string | undefined) ?? '';
      const telefone = (usuario?.telefone as string | undefined) ?? '';
      const texto = `${a.nome} ${email} ${telefone} ${a.numero_publico}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (busca && !texto.includes(busca)) return [];
      if (filtro.situacao && assinatura?.situacao !== filtro.situacao) return [];
      if (filtro.planoId && assinatura?.planoId !== filtro.planoId) return [];
      return [{ assinante: assinanteDe(a), email, telefone, assinatura, plano: planoLinha ? planoDe(planoLinha) : null }];
    });
    const inicio = (pagina - 1) * tamanho;
    return { itens: itens.slice(inicio, inicio + tamanho), total: itens.length, pagina, tamanho };
  },
  async obter(id) {
    const [assinante] = await linhas('assinantes', 'id', id);
    if (!assinante) return null;
    const [usuario] = await linhas('usuarios', 'id', assinante.usuario_id as string);
    const [assinaturaLinha] = await linhas('assinaturas', 'assinante_id', id);
    const assinatura = assinaturaLinha ? assinaturaDe(assinaturaLinha) : null;
    const [planoLinha] = assinatura ? await linhas('planos', 'id', assinatura.planoId) : [];
    return {
      assinante: assinanteDe(assinante),
      email: (usuario?.email as string | undefined) ?? '',
      telefone: (usuario?.telefone as string | undefined) ?? '',
      assinatura,
      plano: planoLinha ? planoDe(planoLinha) : null,
    };
  },
  async atualizarFoto(assinanteId, fotoUrl) {
    await escreverConta('perfil_foto', { assinanteId, fotoUrl });
  },
  async atualizarDados(usuarioId, dados) {
    await escreverConta('perfil_dados', { usuarioId, ...dados });
  },
};

/** Formatos mostrados na matriz: os mesmos rótulos da administração. */
const FORMATO_JORNADA: Record<string, string> = { serie: 'Série', curso: 'Curso', treinamento: 'Treinamento', travessia: 'Travessia', retiro: 'Retiro' };
const FORMATO_CONTEUDO: Record<string, string> = { audio: 'Áudio', video: 'Vídeo', texto: 'Leitura', pdf: 'E-book', exercicio: 'Exercício' };

/** Lista dos planos reais. Função própria porque o repositório é chamado por um proxy sem `this`. */
async function listarPlanos(): Promise<Plano[]> {
  return (await linhas('planos')).map(planoDe);
}

/** Linha de `planos_versoes`: condições congeladas de uma versão comercial. */
interface VersaoBanco {
  id: string;
  plano_id: string;
  versao: number;
  dados: Plano;
  vigente_desde: string;
  vigente_ate: string | null;
  situacao: 'vigente' | 'encerrada' | 'futura';
  alterada_por: string | null;
}

async function listarVersoes(): Promise<VersaoBanco[]> {
  const { data, error } = await banco().from('planos_versoes').select('*').order('vigente_desde', { ascending: false });
  conferir([{ error }]);
  return (data ?? []) as unknown as VersaoBanco[];
}

/**
 * Catálogo com a versão em vigor, a programada e as encerradas. Se uma versão
 * programada já venceu, o servidor a aplica antes da leitura.
 */
async function carregarCatalogo(): Promise<PlanoCatalogo[]> {
  let [planosAtuais, versoes] = await Promise.all([listarPlanos(), listarVersoes()]);
  const vencida = versoes.some((v) => v.situacao === 'futura' && Date.parse(v.vigente_desde) <= Date.now());
  if (vencida) {
    await escreverConta('planos_aplicar_futuras', {});
    [planosAtuais, versoes] = await Promise.all([listarPlanos(), listarVersoes()]);
  }
  return planosAtuais.map((atual) => {
    const doPlano = versoes.filter((v) => v.plano_id === atual.id);
    const futura = doPlano.find((v) => v.situacao === 'futura');
    const encerradas = doPlano
      .filter((v) => v.situacao === 'encerrada')
      .sort((a, b) => b.versao - a.versao)
      .map((v) => ({
        versao: v.versao,
        plano: v.dados,
        vigenteDesde: v.vigente_desde,
        vigenteAte: v.vigente_ate ?? v.vigente_desde,
        alteradaPor: v.alterada_por ?? 'equipe',
      }));
    return {
      atual,
      futura: futura ? { plano: futura.dados, aPartirDe: futura.vigente_desde, alteradaPor: futura.alterada_por ?? 'equipe' } : null,
      versoes: encerradas,
    };
  });
}

export const planosSupabase: PlanosRepository = {
  listar: listarPlanos,
  listarCatalogo: carregarCatalogo,
  async obterCatalogo(id) {
    return (await carregarCatalogo()).find((r) => r.atual.id === id) ?? null;
  },
  async salvar(plano, opcoes) {
    await escreverConta('plano_salvar', { plano, aPartirDe: opcoes.aPartirDe, alteradaPor: opcoes.alteradaPor });
    // Relê para trazer a versão que o servidor decidiu.
    return (await carregarCatalogo()).find((r) => r.atual.id === plano.id) ?? { atual: plano, futura: null, versoes: [] };
  },
  async descartarVersaoFutura(id) {
    await escreverConta('plano_descartar_futura', { id });
  },
  async listarItensVinculaveis() {
    const [conteudos, jornadas] = await Promise.all([
      conteudosSupabase.listar({ incluirNaoPublicados: true }),
      conteudosSupabase.listarJornadas({ incluirNaoPublicados: true }),
    ]);
    const itens: ItemVinculavel[] = [
      ...jornadas.map((j) => ({
        id: j.id,
        tipo: 'jornada' as const,
        titulo: j.titulo,
        formato: FORMATO_JORNADA[j.tipo] ?? 'Jornada',
        planosAutorizados: j.planosAutorizados,
        programado: j.liberacao.modo !== 'imediata',
        bloqueado: false,
      })),
      ...conteudos
        .map((c) => ({
          id: c.id,
          tipo: 'conteudo' as const,
          titulo: c.titulo,
          formato: FORMATO_CONTEUDO[c.tipoMidia] ?? 'Conteúdo',
          planosAutorizados: c.planosAutorizados,
          programado: c.classificacaoTemporal === 'sazonal',
          bloqueado: false,
        })),
    ];
    return itens.sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
  },
  async definirPlanosDoItem(item, planoIds) {
    await escreverConta('planos_item', { item, planoIds });
  },
};

/** Assinatura mais recente da pessoa. Função própria pelo mesmo motivo de `listarPlanos`. */
async function assinaturaAtualDe(assinanteId: string): Promise<Assinatura | null> {
  const { data, error } = await banco().from('assinaturas').select('*').eq('assinante_id', assinanteId).order('criado_em', { ascending: false }).limit(1).maybeSingle();
  conferir([{ error }]);
  return data ? assinaturaDe(data as unknown as Record<string, unknown>) : null;
}

export const assinaturasSupabase: AssinaturasRepository = {
  obterAtual: assinaturaAtualDe,
  // O servidor identifica a pessoa pela sessão, nunca por um id enviado.
  async iniciarPeriodoGratis() {
    await chamarServidor(clienteSupabase, '/api/gratis', {});
  },
  async confirmarGrupoGratis() {
    await chamarServidor(clienteSupabase, '/api/gratis', { grupo: true });
  },
  async listarEventos(assinanteId) {
    return (await linhas('historico_assinaturas', 'assinante_id', assinanteId)).map((r) => ({
      id: r.id as string,
      assinanteId: r.assinante_id as string,
      tipo: r.tipo as EventoAssinatura['tipo'],
      em: r.em as string,
      planoDe: (r.plano_de as string | null) ?? null,
      planoPara: (r.plano_para as string | null) ?? null,
      pagamentoId: (r.pagamento_id as string | null) ?? null,
      motivo: (r.motivo as string | null) ?? null,
    })) as unknown as EventoAssinatura[];
  },
  async cancelar(assinanteId, motivo) {
    const atual = await assinaturaAtualDe(assinanteId);
    if (!atual) return falha('sem_permissao');
    await escreverConta('assinatura_cancelar', { assinanteId, motivo });
    return (await assinaturaAtualDe(assinanteId)) ?? falha('sem_permissao');
  },
  async definirRenovacaoAutomatica(assinanteId, ligada) {
    const atual = await assinaturaAtualDe(assinanteId);
    if (!atual) return falha('sem_permissao');
    await escreverConta('assinatura_renovacao', { assinanteId, ligada });
    return (await assinaturaAtualDe(assinanteId)) ?? falha('sem_permissao');
  },
};

export const pagamentosSupabase: PagamentosRepository = {
  async listar(assinanteId) {
    return (await linhas('pagamentos', 'assinante_id', assinanteId)).map(pagamentoDe);
  },
  async obter(assinanteId, id) {
    const [linha] = await linhas('pagamentos', 'id', id);
    return linha && linha.assinante_id === assinanteId ? pagamentoDe(linha) : null;
  },
  async iniciar(pedido) {
    // Valor, condições e operação são decididos no servidor a partir do plano gravado.
    const linha = await escreverConta('pagamento_iniciar', { ...pedido });
    if (!linha || typeof linha !== 'object') return falha('desconhecido');
    return pagamentoDe(linha as Record<string, unknown>);
  },
  async preverCupom(planoId, codigo, metodo) {
    return chamarServidor<PreviaCupom>(clienteSupabase, '/api/pagamentos/cupom', { planoId, codigo, metodo });
  },
  async obterCobrancaPix(_assinanteId, id) {
    return chamarServidor<CobrancaPix>(clienteSupabase, '/api/pagamentos/cobranca', { pagamentoId: id });
  },
  async simularPagamentoSandbox(_assinanteId, id) {
    await chamarServidor(clienteSupabase, '/api/pagamentos/sandbox', { pagamentoId: id });
  },
  async verificarPagamento(_assinanteId, id) {
    const linha = await chamarServidor<Record<string, unknown>>(clienteSupabase, '/api/pagamentos/verificar', { pagamentoId: id });
    return pagamentoDe(linha);
  },
  async iniciarCobrancaCartao(_assinanteId, id) {
    const { url } = await chamarServidor<{ url: string }>(clienteSupabase, '/api/pagamentos/checkout', { pagamentoId: id });
    return url;
  },
  async listarCartoesDemonstracao() {
    return [];
  },
  async pagarComCartao() {
    return falha('sem_permissao');
  },
  async simularRetornoPix() {
    return falha('sem_permissao');
  },
  async solicitarReembolso(assinanteId, id, motivo) {
    const linha = await escreverConta('pagamento_reembolso_solicitar', { id, motivo });
    if (!linha || typeof linha !== 'object') return falha('desconhecido');
    const p = pagamentoDe(linha as Record<string, unknown>);
    return p.assinanteId === assinanteId ? p : falha('sem_permissao');
  },
};

export const privacidadeSupabase: PrivacidadeRepository = {
  async obterSolicitacaoExclusao(usuarioId) {
    const [linha] = await linhas('solicitacoes_exclusao', 'usuario_id', usuarioId);
    return linha ? { solicitadaEm: linha.solicitada_em as string, situacao: 'registrada' as const } : null;
  },
  async solicitarExclusao(usuarioId) {
    const { error } = await banco().from('solicitacoes_exclusao').upsert({ usuario_id: usuarioId }, { onConflict: 'usuario_id' });
    conferir([{ error }]);
    invalidarConsultas();
    return { solicitadaEm: new Date().toISOString(), situacao: 'registrada' as const };
  },
  async desistirExclusao(usuarioId) {
    const { error } = await banco().from('solicitacoes_exclusao').delete().eq('usuario_id', usuarioId);
    conferir([{ error }]);
    invalidarConsultas();
  },
  async listarSolicitacoesExclusao() {
    return (await linhas('solicitacoes_exclusao')).map((r) => ({
      usuarioId: r.usuario_id as string,
      solicitacao: { solicitadaEm: r.solicitada_em as string, situacao: 'registrada' as const },
    }));
  },
};

import { atualizarAdministradorNoServidor, listarAdministradoresNoServidor, mudarContaNoServidor } from './governancaRemota';

export const administracaoSupabase: AdministracaoRepository = {
  async obterAdministrador(usuarioId) {
    const [linha] = await linhas('administradores', 'usuario_id', usuarioId);
    if (!linha) return null;
    const [funcoes, individuais, permissoes] = await Promise.all([
      linhas('administrador_funcoes', 'administrador_id', linha.id as string),
      linhas('administrador_permissoes', 'administrador_id', linha.id as string),
      linhas('permissoes'),
    ]);
    const permissaoPorId = new Map(permissoes.map((p) => [p.id as string, p]));
    const permissoesIndividuais = individuais.flatMap((i): PermissaoIndividual[] => {
      const p = permissaoPorId.get(i.permissao_id as string);
      if (!p) return [];
      return [{ modulo: p.modulo as ModuloChave, acao: p.acao as Acao, escopo: p.escopo as Escopo, tipo: i.tipo as 'concessao' | 'negacao', motivo: (i.motivo as string | null) ?? '' }];
    });
    return {
      id: linha.id as string,
      usuarioId,
      situacao: linha.situacao === 'ativo' ? 'ativo' : 'suspenso',
      funcaoIds: funcoes.map((f) => f.funcao_id as string),
      permissoesIndividuais,
    } satisfies Administrador;
  },
  async listarFuncoes() {
    return carregarFuncoes();
  },
  async listarAdministradores() {
    const fichas = await listarAdministradoresNoServidor();
    return fichas.map((ficha) => ({
      administrador: ficha.administrador,
      usuario: {
        id: ficha.administrador.usuarioId,
        tipo: ficha.master ? ('master' as const) : ('administrador' as const),
        nome: ficha.nome,
        email: ficha.email,
        telefone: ficha.telefone,
        situacao: ficha.administrador.situacao,
        fotoUrl: ficha.fotoUrl,
        criadoEm: ficha.criadoEm,
      },
    }));
  },
  async carregarBase(): Promise<BaseAdministrativa> {
    const [assinantes, usuarios, assinaturas, planos, pagamentos, historico] = await Promise.all([
      linhas('assinantes'), linhas('usuarios'), linhas('assinaturas'), linhas('planos'), linhas('pagamentos'), linhas('historico_assinaturas'),
    ]);
    const usuarioPor = new Map(usuarios.map((u) => [u.id as string, u]));
    const assinaturaPor = new Map(assinaturas.map((a) => [a.assinante_id as string, a]));
    const planoPor = new Map(planos.map((p) => [p.id as string, p]));
    const registros = assinantes.flatMap((a) => {
      const usuario = usuarioPor.get(a.usuario_id as string);
      const linhaAssinatura = assinaturaPor.get(a.id as string);
      const assinatura = linhaAssinatura ? assinaturaDe(linhaAssinatura) : null;
      const planoLinha = assinatura ? planoPor.get(assinatura.planoId) : null;
      // Equipe tem acesso institucional e nunca conta como assinante, salvo se contratou um plano.
      if (usuario && usuario.tipo !== 'assinante' && !assinatura) return [];
      return [{
        assinante: assinanteDe(a),
        email: (usuario?.email as string | undefined) ?? '',
        telefone: (usuario?.telefone as string | undefined) ?? '',
        cadastradoEm: (usuario?.criado_em as string | undefined) ?? '',
        situacaoConta: (usuario?.situacao === 'ativo' ? 'ativo' : 'suspenso') as 'ativo' | 'suspenso',
        assinatura,
        plano: planoLinha ? planoDe(planoLinha) : null,
        // Último acesso gravado na própria conta no momento da entrada (PD-139).
        ultimoAcessoEm: (usuario?.ultimo_acesso as string | undefined) ?? null,
        aceitaComunicacoes: false,
      }];
    });
    return {
      registros,
      planos: planos.map(planoDe),
      eventos: historico.map((r) => ({ ...r, assinanteId: r.assinante_id, planoDe: r.plano_de, planoPara: r.plano_para, pagamentoId: r.pagamento_id })) as unknown as EventoAssinatura[],
      pagamentos: pagamentos.map(pagamentoDe),
      chamados: await listarAdmin('suporte', 'chamados'),
      etiquetas: await listarAdmin('crm', 'etiquetas'),
      atribuicoes: await listarAdmin('crm', 'atribuicoes'),
      segmentos: await listarAdmin('crm', 'segmentos'),
      acoesAcesso: await listarAdmin('acessos', 'acoes'),
    };
  },
  async registrarOperacao(registro) {
    const r = registro as unknown as { modulo?: string; acao?: string; alvo?: unknown; detalhe?: string };
    await registrarNoServidor({
      categoria: 'operacao',
      acao: r.acao ?? 'operacao',
      modulo: r.modulo ?? 'governanca',
      alvo: r.alvo ?? null,
      detalhe: r.detalhe ?? null,
    });
  },
  listarOperacoes: async () => (await listarAdmin<OperacaoGravada>('governanca', 'operacoes')).map(normalizarOperacao),
  async registrarAcesso(usuarioId) {
    await salvarAdmin('governanca', 'acessos', { id: usuarioId, usuarioId, em: new Date().toISOString() });
  },
};

export const governancaSupabase: GovernancaRepository = {
  listarFichas: () => listarAdministradoresNoServidor(),
  salvarFicha: (ficha) => atualizarAdministradorNoServidor(ficha.administrador.id, {
    nome: ficha.nome,
    email: ficha.email,
    telefone: ficha.telefone,
    departamento: ficha.departamento,
    situacao: ficha.arquivado ? 'arquivado' : ficha.administrador.situacao,
    funcaoIds: ficha.administrador.funcaoIds,
    permissoesIndividuais: ficha.administrador.permissoesIndividuais,
  }).then(() => undefined),
  mudarConta: mudarContaNoServidor,
  listarFuncoes: carregarFuncoes,
  salvarFuncao: gravarFuncao,
  listarHistorico: () => listarAdmin('governanca', 'historico'),
  async registrarHistorico(registro) {
    const item = { ...registro, id: uuid() };
    await salvarAdmin('governanca', 'historico', item);
    return item as never;
  },
  listarEventos: () => listarAdmin('auditoria', 'eventos'),
  async registrarEvento(registro) {
    await registrarNoServidor({
      categoria: registro.categoria,
      acao: registro.acao,
      modulo: registro.modulo ?? null,
      alvo: registro.recurso ?? null,
      detalhe: registro.detalhe ?? null,
    });
    return { ...registro, id: uuid(), em: new Date().toISOString() } as never;
  },
  listarSessoesSuporte: () => listarAdmin('suporte', 'sessoes'),
  salvarSessaoSuporte: (sessao) => salvarAdmin('suporte', 'sessoes', sessao),
  async listarUltimosAcessos() {
    // Fonte única: a coluna da própria conta, gravada na entrada (PD-139).
    const { data, error } = await clienteSupabase.from('usuarios').select('id, ultimo_acesso');
    if (error) throw new ErroAcesso('conexao', { cause: error });
    const acessos: Record<string, string> = {};
    for (const linha of data ?? []) {
      if (linha.ultimo_acesso) acessos[linha.id as string] = linha.ultimo_acesso as string;
    }
    return acessos;
  },
  async obterConfiguracao() {
    return (await obterAdmin('governanca', 'configuracao', 'principal')) ?? {
      periodoPadraoLogsDias: 30, avisoEquipe: '', atualizadoEm: new Date().toISOString(), atualizadoPor: 'sistema',
    };
  },
  salvarConfiguracao: (configuracao) => salvarAdmin('governanca', 'configuracao', { ...configuracao, id: 'principal' }),
  async obterModulosDesativados() {
    const registro = await obterAdmin<{ desativados?: ModuloChave[] }>('governanca', 'modulos_desativados', 'principal');
    return registro?.desativados ?? [];
  },
  async salvarModulosDesativados({ desativados, motivo, por }) {
    // Escrita privilegiada: o servidor confere a permissão e registra o histórico.
    await escreverConta('modulos_desativados_salvar', { desativados, motivo, por });
  },
};

export const crmSupabase: CrmRepository = {
  salvarEtiqueta: (etiqueta) => salvarColecao('crm', 'etiquetas', etiqueta),
  async atribuirEtiqueta(assinanteId, etiquetaId) {
    await salvarColecao('crm', 'atribuicoes', { id: `${assinanteId}:${etiquetaId}`, assinanteId, etiquetaId });
  },
  async removerEtiqueta(assinanteId, etiquetaId) {
    await removerColecao('crm', 'atribuicoes', `${assinanteId}:${etiquetaId}`);
  },
  salvarSegmento: (segmento) => salvarColecao('crm', 'segmentos', segmento),
  excluirSegmento: (id) => removerColecao('crm', 'segmentos', id),
  async listarObservacoes(assinanteId) {
    return (await listarAdmin<{ assinanteId: string }>('crm', 'observacoes')).filter((o) => o.assinanteId === assinanteId) as never;
  },
  async salvarObservacao(observacao) {
    const item = { ...observacao, id: observacao.id ?? uuid() };
    await salvarColecao('crm', 'observacoes', item);
    return item as never;
  },
};

export const suporteSupabase: SuporteRepository = {
  listar: () => listarAdmin('suporte', 'chamados'),
  obter: (id) => obterAdmin('suporte', 'chamados', id),
  // A escrita passa pelo servidor: ele confere a identidade, aplica o fluxo e grava
  // com service_role. O assinante só atende o próprio pedido (PD-186).
  async abrir(dados) {
    const { chamado } = await chamarServidor<{ chamado: Chamado }>(clienteSupabase, '/api/suporte/escrita', { operacao: 'abrir', chamado: dados });
    return chamado;
  },
  async atualizar(id, mudanca) {
    const { chamado } = await chamarServidor<{ chamado: Chamado }>(clienteSupabase, '/api/suporte/escrita', { operacao: 'atualizar', id, mudanca });
    return chamado;
  },
};

export const acessosSupabase: AcessosRepository = {
  async listar(assinanteId) {
    const acoes = await listarAdmin<{ assinanteId?: string }>('acessos', 'acoes');
    return (assinanteId ? acoes.filter((a) => a.assinanteId === assinanteId) : acoes) as never;
  },
  async aplicar(pedido) {
    // O servidor muda a assinatura e registra quem fez, com o antes e o depois.
    return (await escreverConta('acesso_aplicar', { ...pedido })) as never;
  },
};

export const notificacoesSupabase: NotificacoesRepository = {
  async listar(usuarioId) {
    const { data, error } = await banco().from('notificacoes').select('*').eq('usuario_id', usuarioId).order('criada_em', { ascending: false });
    conferir([{ error }]);
    return (data ?? []).map((r) => ({
      id: r.id as string,
      usuarioId: r.usuario_id as string,
      tipo: 'sistema' as const,
      titulo: r.titulo as string,
      corpo: r.texto as string,
      destino: (r.destino as string | null) ?? null,
      criadaEm: r.criada_em as string,
      lidaEm: (r.lida_em as string | null) ?? null,
    })) as never;
  },
  async marcarComoLida(id) {
    const { error } = await banco().from('notificacoes').update({ lida_em: new Date().toISOString() }).eq('id', id);
    conferir([{ error }]);
  },
  async marcarTodasComoLidas(usuarioId) {
    const { error } = await banco().from('notificacoes').update({ lida_em: new Date().toISOString() }).eq('usuario_id', usuarioId).is('lida_em', null);
    conferir([{ error }]);
  },
  async registrar(notificacao) {
    await escreverConta('notificacao_registrar', { notificacao });
  },
};

export const relacionamentoSupabase: RelacionamentoRepository = {
  listarAutomacoes: () => listarAdmin('automacoes', 'automacoes'),
  async salvarAutomacao(automacao) {
    await salvarColecao('automacoes', 'automacoes', automacao);
  },
  async listarVersoesAutomacao(id) {
    return (await listarAdmin<{ automacaoId: string }>('automacoes', 'versoes_automacoes')).filter((v) => v.automacaoId === id) as never;
  },
  listarModelos: () => listarAdmin('automacoes', 'modelos'),
  async salvarModelo(modelo) {
    await salvarColecao('automacoes', 'modelos', modelo);
  },
  async listarVersoesModelo(id) {
    return (await listarAdmin<{ modeloId: string }>('automacoes', 'versoes_modelos')).filter((v) => v.modeloId === id) as never;
  },
  listarCanais: () => listarAdmin('automacoes', 'canais'),
  salvarCanal: (canal) => salvarColecao('automacoes', 'canais', canal),
  async listarFila() {
    const { data, error } = await banco().from('execucoes_automacao').select('*').order('programada_para');
    conferir([{ error }]);
    return (data ?? []) as never;
  },
  async salvarItensFila(itens) {
    await escreverConta('fila_salvar', { itens });
  },
  listarConsentimentos: () => listarAdmin('automacoes', 'consentimentos'),
  async registrarConsentimento(registro) {
    await salvarColecao('automacoes', 'consentimentos', registro);
  },
  async obterPreferencias(assinanteId) {
    const [linha] = await linhas('perfis_preferencias', 'usuario_id', assinanteId);
    return (linha?.consentimentos as never) ?? null;
  },
};

export const financeiroSupabase: FinanceiroRepository = {
  listarOcorrencias: async () => (await dadosDoServidor('conciliacao')).ocorrencias,
  listarRegistrosExternos: async () => (await dadosDoServidor('conciliacao')).registrosExternos,
  listarAjustes: () => listarAdmin('financeiro', 'ajustes'),
  registrarAjuste: (ajuste) => salvarColecao('financeiro', 'ajustes', ajuste),
  listarAnalises: () => listarAdmin('financeiro', 'analises'),
  salvarAnalise: (analise) => salvarColecao('financeiro', 'analises', { ...analise, id: uuid() }),
  listarCupons: () => listarAdmin('financeiro', 'cupons'),
  salvarCupom: (cupom) => salvarColecao('financeiro', 'cupons', cupom),
  listarHistorico: () => listarAdmin('financeiro', 'historico'),
  async registrarHistorico(registro) {
    // Quem decide reembolso pode não ser o ADM Master: o registro passa pelo servidor.
    if (registro.acao.startsWith('reembolso_')) {
      await escreverConta('reembolso_historico', { ...registro });
      return;
    }
    await salvarColecao('financeiro', 'historico', { ...registro, id: uuid() });
  },
  async atualizarCobranca(pagamentoId, mudanca) {
    // Decisão de reembolso é executada pelo servidor no provedor de pagamento,
    // que também controla o estado do estorno; o navegador não decide isso.
    const reembolso = mudanca.reembolso;
    if (reembolso && (reembolso.situacao === 'aprovado' || reembolso.situacao === 'recusado')) {
      const linha = await escreverConta('pagamento_reembolso_decidir', {
        id: pagamentoId,
        aprovar: reembolso.situacao === 'aprovado',
        valorCentavos: reembolso.valorAprovadoCentavos ?? null,
        justificativa: reembolso.justificativa ?? '',
        decididoPor: reembolso.decididoPor ?? null,
      });
      if (!linha || typeof linha !== 'object') throw new ErroAcesso('desconhecido');
      return pagamentoDe(linha as Record<string, unknown>);
    }
    await escreverConta('pagamento_atualizar', { id: pagamentoId, mudanca });
    const [linha] = await linhas('pagamentos', 'id', pagamentoId);
    if (!linha) throw new ErroAcesso('sem_permissao');
    return pagamentoDe(linha);
  },
};

/** Sem tarifas registradas: ninguém é responsável até a decisão da responsável (PD-154). */
const TARIFAS_PADRAO: RegraSplit['tarifas'] = { modalidade: 'a_definir', responsavel: 'floxhub', rateioFloxhubBp: 5000, porForma: { pix: 'a_definir', cartao: 'a_definir' }, porTipo: {} };

export const splitSupabase: SplitRepository = {
  async listarRegras() {
    const dados = await dadosDoServidor('regras');
    return ((dados.regras as unknown[]) as Array<Record<string, unknown>>).map((r) => ({
      versao: String(r.versao),
      valorMesFloxhubCentavos: Number(r.valor_fixo_centavos),
      vigenteDesde: r.vigente_desde,
      vigenteAte: (r.vigente_ate as string | null) ?? null,
      tarifas: (r.tarifas as RegraSplit['tarifas'] | null) ?? TARIFAS_PADRAO,
      parametros: (r.parametros as RegraSplit['parametros'] | null) ?? undefined,
      observacao: (r.observacao as string | null) ?? '',
      criadaEm: r.criado_em as string,
      criadaPor: (r.criada_por as string | null) ?? 'sistema',
    })) as unknown as RegraSplit[];
  },
  async salvarRegras(lista) {
    for (const regra of lista) {
      await escreverNoServidor('regra', {
        versao: regra.versao,
        valorFixoCentavos: regra.valorMesFloxhubCentavos,
        responsavelTarifa: regra.tarifas?.responsavel ?? 'a_definir',
        vigenteDesde: regra.vigenteDesde,
        vigenteAte: regra.vigenteAte,
        observacao: regra.observacao,
        tarifas: regra.tarifas,
        parametros: regra.parametros ?? null,
        criadaPor: regra.criadaPor,
      });
    }
  },
  async listarBeneficiarios() {
    const dados = await dadosDoServidor('beneficiarios');
    return ((dados.beneficiarios as unknown[]) as Array<Record<string, unknown>>).map((r) => ({
      id: r.id as string,
      razaoSocial: (r.razao_social as string | null) ?? (r.nome_fantasia as string),
      nomeFantasia: r.nome_fantasia as string,
      cnpj: (r.cnpj as string | null) ?? '',
      responsavelLegal: (r.responsavel_legal as string | null) ?? '',
      contatoEmail: (r.contato_email as string | null) ?? '',
      contatoTelefone: (r.contato_telefone as string | null) ?? '',
      contaGateway: (r.conta_gateway as string | null) ?? null,
      carteiraId: (r.wallet_id as string | null) ?? (r.id as string),
      statusCadastral: (r.status_cadastral as Beneficiario['statusCadastral'] | null) ?? 'em_preparacao',
      contaDestino: (r.conta_destino as Beneficiario['contaDestino'] | null) ?? { id: r.id as string, descricao: '', titular: '', validada: false },
      chavePix: (r.chave_pix as string | null) ?? null,
      administradoresFinanceiros: (r.administradores_financeiros as string[] | null) ?? [],
      estruturas: (r.estruturas as Beneficiario['estruturas'] | null) ?? [],
      atualizadoEm: (r.atualizado_em as string | null) ?? '',
      atualizadoPor: (r.atualizado_por as string | null) ?? 'sistema',
    })) as unknown as Beneficiario[];
  },
  async salvarBeneficiario(beneficiario) {
    await escreverNoServidor('beneficiario', { ...beneficiario, walletId: beneficiario.carteiraId });
  },
  async listarSaques() {
    const dados = await dadosDoServidor('saques');
    return ((dados.saques as unknown[]) as Array<Record<string, unknown>>).map((r) => ({
      id: r.id as string,
      codigo: (r.codigo as string | null) ?? (r.id as string),
      beneficiarioId: r.beneficiario_id as string,
      valorCentavos: Number(r.valor_centavos),
      contaDestinoId: (r.conta_destino_id as string | null) ?? '',
      contaDestinoDescricao: (r.conta_destino_descricao as string | null) ?? '',
      situacao: r.situacao as Saque['situacao'],
      solicitadoEm: r.criado_em as string,
      solicitadoPor: r.solicitado_por as string,
      chaveIdempotencia: r.chave_idempotencia as string,
      concluidoEm: (r.concluido_em as string | null) ?? null,
      historico: (r.historico as Saque['historico'] | null) ?? [],
    })) as unknown as Saque[];
  },
  async registrarSaque(saque) {
    await escreverNoServidor('saque', {
      id: saque.id ?? uuid(),
      beneficiarioId: saque.beneficiarioId,
      valorCentavos: saque.valorCentavos,
      situacao: saque.situacao,
      chaveIdempotencia: saque.chaveIdempotencia,
      solicitadoPor: saque.solicitadoPor,
      codigo: saque.codigo,
      contaDestinoId: saque.contaDestinoId,
      contaDestinoDescricao: saque.contaDestinoDescricao,
      concluidoEm: saque.concluidoEm,
      historico: saque.historico,
    });
    return saque;
  },
  async obterGateway() {
    const salvo = (await dadosDoServidor('gateway')).gateway as ConfiguracaoGateway | null;
    // Sem configuração salva, todas as capacidades começam "a verificar" em vez de vazio.
    const capacidades = Object.fromEntries(
      CAPACIDADES_GATEWAY.map((c) => [c.chave, salvo?.capacidades?.[c.chave] ?? { situacao: 'a_verificar' as const, observacao: '' }]),
    ) as ConfiguracaoGateway['capacidades'];
    return {
      provedorEmAvaliacao: salvo?.provedorEmAvaliacao ?? 'nao_definido',
      capacidades,
      atualizadoEm: salvo?.atualizadoEm ?? '',
      atualizadoPor: salvo?.atualizadoPor ?? '',
    };
  },
  salvarGateway: (configuracao) => escreverNoServidor('gateway', { ...configuracao, id: 'principal' }),
  listarHistorico: async () => (await dadosDoServidor('historico_split')).historicoSplit,
  registrarHistorico: (registro) =>
    escreverNoServidor('historico_split', { ...registro, id: uuid(), em: new Date().toISOString() } as unknown as Record<string, unknown>),
};
