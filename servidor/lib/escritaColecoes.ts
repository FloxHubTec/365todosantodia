/**
 * Escrita das coleções de gestão em `dados_administrativos` (CRM, cupons, automações etc.).
 *
 * No banco, só o ADM Master escreve direto nessa tabela. A equipe grava por aqui, com a
 * mesma permissão exigida pelo serviço da SPA. A situação anterior vem sempre do banco e
 * a autoria vem sempre da sessão, nunca do navegador.
 */
import { exigirPermissaoNoServidor } from './autorizacaoAdministrativa';
import { clienteServidor } from './clienteServidor';
import { assinanteDaConta, type ContaAutenticada } from './conta';
import { ErroApi } from './erros';

type Dados = Record<string, unknown>;
/** Módulo e ação. Ações separadas por `|` são alternativas. */
type Requisito = [modulo: string, acao: string];

interface Contexto {
  conta: ContaAutenticada;
  antes: Dados | null;
  novo: Dados;
}

interface Regra {
  /** Todos os requisitos precisam ser atendidos. */
  exige: (c: Contexto) => Requisito[] | Promise<Requisito[]>;
  /** Registro de histórico: só entra, nunca é alterado. */
  somenteInclusao?: boolean;
  /** Confere e ajusta o registro antes de gravar. */
  preparar?: (c: Contexto) => Dados;
  /** Permissão para remover. Sem ela, a coleção não aceita remoção. */
  remover?: Requisito;
  /** Coleção que guarda cada versão gravada e o campo que aponta para o item. */
  versoes?: { colecao: string; campo: string };
}

const txt = (v: unknown): string => (typeof v === 'string' ? v : '');
const semPermissao = () => new ErroApi('SEM_PERMISSAO', 'Sua conta não tem permissão para esta ação.');
const invalido = (mensagem: string) => new ErroApi('DADOS_INVALIDOS', mensagem);

function conferir(error: unknown): void {
  if (error) throw new ErroApi('INTERNO', 'Não foi possível salvar agora.', { causa: error });
}

const criarOuEditar = (modulo: string) => ({ antes }: Contexto): Requisito[] => [[modulo, antes ? 'editar' : 'criar']];
const comAutor = ({ conta, novo }: Contexto): Dados => ({ ...novo, autor: { id: conta.usuario.id, nome: conta.nome } });

/** Quem pode registrar cada acontecimento do histórico financeiro. O resto é do ADM Master. */
const HISTORICO_FINANCEIRO: Record<string, Requisito> = {
  cobranca_cancelada: ['transacoes', 'gerenciar'],
  conciliacao_em_analise: ['conciliacao', 'gerenciar'],
  cupom_salvo: ['cupons', 'criar|editar'],
  cupom_status: ['cupons', 'gerenciar'],
};

const ehAvulsa = (d: Dados | null) => d?.gatilho === 'envio_avulso';

function exigirDaAutomacao({ antes, novo }: Contexto): Requisito[] {
  const mudouStatus = antes !== null && antes.status !== novo.status;
  if (ehAvulsa(novo) && (antes === null || ehAvulsa(antes))) {
    if (!antes) return novo.status === 'rascunho' ? [['notificacoes', 'criar']] : [['notificacoes', 'criar'], ['notificacoes', 'agendar']];
    if (mudouStatus) return [['notificacoes', 'agendar']];
  }
  if (!antes) return novo.status === 'rascunho' ? [['automacoes', 'criar']] : [['automacoes', 'criar'], ['automacoes', 'gerenciar']];
  if (mudouStatus) return [['automacoes', 'gerenciar']];
  return antes.status === 'ativa' ? [['automacoes', 'editar'], ['automacoes', 'gerenciar']] : [['automacoes', 'editar']];
}

async function exigirDoModelo({ antes, novo }: Contexto): Promise<Requisito[]> {
  if (!antes) {
    if (novo.categoria === 'avulso') return [['notificacoes', 'criar']];
    return novo.status === 'rascunho' ? [['automacoes', 'criar']] : [['automacoes', 'criar'], ['automacoes', 'gerenciar']];
  }
  if (antes.status !== novo.status) return [['automacoes', 'gerenciar']];
  const { data, error } = await clienteServidor()
    .from('dados_administrativos')
    .select('registro_id')
    .eq('modulo', 'automacoes')
    .eq('colecao', 'automacoes')
    .eq('dados->>modeloId', txt(novo.id))
    .eq('dados->>status', 'ativa')
    .limit(1);
  conferir(error);
  return data?.length ? [['automacoes', 'editar'], ['automacoes', 'gerenciar']] : [['automacoes', 'editar']];
}

const STATUS_CUPOM: Record<string, string[]> = {
  rascunho: ['ativo', 'encerrado'],
  ativo: ['pausado', 'encerrado'],
  pausado: ['ativo', 'encerrado'],
  encerrado: [],
};

function prepararCupom({ conta, antes, novo }: Contexto): Dados {
  const assinatura = { atualizadoPor: conta.nome };
  if (!antes) {
    if (novo.status !== 'rascunho') throw invalido('Um cupom novo começa como rascunho.');
    return { ...novo, ...assinatura };
  }
  const de = txt(antes.status);
  if (novo.status !== antes.status) {
    if (!STATUS_CUPOM[de]?.includes(txt(novo.status))) throw invalido('Esta mudança não vale para a situação atual do cupom.');
    // Mudar a situação não leva junto uma mudança de valor ou de validade.
    return { ...antes, status: novo.status, atualizadoEm: novo.atualizadoEm, ...assinatura };
  }
  if (de === 'ativo') throw invalido('Pause o cupom antes de editar.');
  if (de === 'encerrado') throw invalido('Cupom encerrado não é editado.');
  return { ...novo, ...assinatura };
}

function prepararObservacao(c: Contexto): Dados {
  const restrita = [c.antes, c.novo].some((d) => d !== null && d.visibilidade !== 'equipe');
  if (restrita && c.conta.tipo !== 'master') throw semPermissao();
  return comAutor(c);
}

const REGRAS: Record<string, Regra> = {
  'crm/etiquetas': { exige: () => [['segmentos', 'editar']] },
  'crm/atribuicoes': { exige: () => [['segmentos', 'editar']], remover: ['segmentos', 'editar'] },
  'crm/segmentos': { exige: criarOuEditar('segmentos'), remover: ['segmentos', 'excluir'] },
  'crm/observacoes': { exige: criarOuEditar('observacoes'), preparar: prepararObservacao },
  'automacoes/automacoes': { exige: exigirDaAutomacao, versoes: { colecao: 'versoes_automacoes', campo: 'automacaoId' } },
  'automacoes/modelos': { exige: exigirDoModelo, versoes: { colecao: 'versoes_modelos', campo: 'modeloId' } },
  'automacoes/canais': { exige: () => [['marketing', 'editar']] },
  'financeiro/analises': {
    exige: () => [['conciliacao', 'gerenciar']],
    somenteInclusao: true,
    preparar: ({ conta, novo }) => ({ ...novo, por: conta.nome }),
  },
  'financeiro/cupons': {
    exige: ({ antes, novo }) => [['cupons', !antes ? 'criar' : antes.status !== novo.status ? 'gerenciar' : 'editar']],
    preparar: prepararCupom,
  },
  'financeiro/historico': {
    exige: ({ novo }) => [HISTORICO_FINANCEIRO[txt(novo.acao)] ?? ['ajustes_financeiros', 'criar']],
    somenteInclusao: true,
    preparar: ({ conta, novo }) => ({ ...novo, por: conta.nome }),
  },
  'financeiro/ajustes': { exige: () => [['ajustes_financeiros', 'criar']], somenteInclusao: true },
  'distribuicao/execucoes': { exige: () => [['distribuicao', 'gerenciar']], somenteInclusao: true },
};

const CONSENTIMENTOS = 'automacoes/consentimentos';

async function exigirTodos(conta: ContaAutenticada, requisitos: Requisito[]): Promise<void> {
  for (const [modulo, acoes] of requisitos) await exigirPermissaoNoServidor(conta, modulo, acoes.split('|'));
}

async function lerRegistro(modulo: string, colecao: string, id: string): Promise<Dados | null> {
  const { data, error } = await clienteServidor()
    .from('dados_administrativos')
    .select('dados')
    .eq('modulo', modulo)
    .eq('colecao', colecao)
    .eq('registro_id', id)
    .maybeSingle();
  conferir(error);
  return (data?.dados as Dados | undefined) ?? null;
}

/** Inclui (falha se já existe) ou grava por cima, conforme a regra da coleção. */
export async function gravarRegistro(modulo: string, colecao: string, id: string, dados: Dados, somenteInclusao = false): Promise<void> {
  const linha = { modulo, colecao, registro_id: id, dados };
  const tabela = clienteServidor().from('dados_administrativos');
  const { error } = somenteInclusao ? await tabela.insert(linha) : await tabela.upsert(linha, { onConflict: 'modulo,colecao,registro_id' });
  conferir(error);
}

function regraDe(modulo: string, colecao: string): Regra {
  const chave = `${modulo}/${colecao}`;
  const regra = Object.hasOwn(REGRAS, chave) ? REGRAS[chave] : undefined;
  if (!regra) throw invalido('Operação desconhecida.');
  return regra;
}

export async function salvarColecao(conta: ContaAutenticada, pedido: Dados): Promise<void> {
  const modulo = txt(pedido.modulo);
  const colecao = txt(pedido.colecao);
  const novo = pedido.registro as Dados | null | undefined;
  const id = txt(novo?.id);
  if (!novo || typeof novo !== 'object' || !id) throw invalido('Informe o item a salvar.');

  // A escolha de receber avisos é da própria pessoa, sem permissão administrativa.
  if (`${modulo}/${colecao}` === CONSENTIMENTOS) {
    const titular = txt(novo.assinanteId);
    if (titular !== conta.usuario.id && titular !== (await assinanteDaConta(conta))?.id) throw semPermissao();
    await gravarRegistro(modulo, colecao, id, novo, true);
    return;
  }

  const regra = regraDe(modulo, colecao);
  const contexto: Contexto = { conta, antes: await lerRegistro(modulo, colecao, id), novo };
  await exigirTodos(conta, await regra.exige(contexto));
  if (regra.somenteInclusao && contexto.antes) throw invalido('Este registro já existe e não pode ser alterado.');
  const dados = regra.preparar ? regra.preparar(contexto) : novo;
  await gravarRegistro(modulo, colecao, id, dados, regra.somenteInclusao);
  if (regra.versoes) {
    const versaoId = crypto.randomUUID();
    await gravarRegistro(modulo, regra.versoes.colecao, versaoId, {
      id: versaoId,
      [regra.versoes.campo]: id,
      versao: dados.versao,
      dados,
      em: new Date().toISOString(),
    }, true);
  }
}

export async function removerDaColecao(conta: ContaAutenticada, pedido: Dados): Promise<void> {
  const modulo = txt(pedido.modulo);
  const colecao = txt(pedido.colecao);
  const id = txt(pedido.id);
  const { remover } = regraDe(modulo, colecao);
  if (!remover || !id) throw invalido('Este item não pode ser removido.');
  await exigirTodos(conta, [remover]);
  const { error } = await clienteServidor()
    .from('dados_administrativos')
    .delete()
    .eq('modulo', modulo)
    .eq('colecao', colecao)
    .eq('registro_id', id);
  conferir(error);
}
