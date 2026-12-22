/**
 * Ações excepcionais de acesso (liberar, suspender, restabelecer, ajustar vigência e
 * corrigir situação). Mudam a assinatura de verdade e ficam no histórico com a
 * justificativa. Não criam pagamento nem receita.
 */
import { clienteServidor } from './clienteServidor';
import type { ContaAutenticada } from './conta';
import { gravarRegistro } from './escritaColecoes';
import { ErroApi } from './erros';

type Dados = Record<string, unknown>;

export interface AssinaturaAtual {
  situacao: string;
  vencimento: string | null;
}

export interface MudancaAcesso {
  situacao: string;
  vencimento: string | null;
}

const txt = (v: unknown): string => (typeof v === 'string' ? v : '');
const recusar = (mensagem = 'Esta ação não vale para a situação atual da assinatura.') => new ErroApi('DADOS_INVALIDOS', mensagem);
const diaEmRecife = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(d);

function conferir(error: unknown): void {
  if (error) throw new ErroApi('INTERNO', 'Não foi possível concluir a operação agora.', { causa: error });
}

/** Regra pura, igual à da demonstração. Datas são dias civis de Recife. */
export function calcularMudanca(tipo: string, atual: AssinaturaAtual | null, ate: string | null, hoje: string): MudancaAcesso {
  const vigente = atual !== null && (!atual.vencimento || atual.vencimento >= hoje);
  if (tipo === 'liberacao_excepcional') {
    if (!ate || ate <= hoje) throw recusar('Escolha uma data futura para o fim do acesso.');
    if (atual && ['ativa', 'em_atraso'].includes(atual.situacao) && vigente) throw recusar('Esta pessoa já tem acesso. Use o ajuste de vigência.');
    return { situacao: 'ativa', vencimento: ate };
  }
  if (!atual) throw recusar('Esta pessoa ainda não tem assinatura.');
  switch (tipo) {
    case 'suspensao':
      if (atual.situacao === 'suspensa') throw recusar();
      return { situacao: 'suspensa', vencimento: atual.vencimento };
    case 'restabelecimento':
      if (atual.situacao !== 'suspensa') throw recusar();
      return { situacao: vigente ? 'ativa' : 'expirada', vencimento: atual.vencimento };
    case 'ajuste_vigencia':
      if (!ate || atual.situacao === 'pendente') throw recusar();
      return { situacao: ['ativa', 'expirada'].includes(atual.situacao) ? (ate >= hoje ? 'ativa' : 'expirada') : atual.situacao, vencimento: ate };
    case 'correcao_situacao':
      if (['ativa', 'em_atraso'].includes(atual.situacao) && !vigente) return { situacao: 'expirada', vencimento: atual.vencimento };
      if (atual.situacao === 'expirada' && vigente) return { situacao: 'ativa', vencimento: atual.vencimento };
      throw recusar();
    default:
      throw recusar('Operação desconhecida.');
  }
}

/** A permissão (`acessos:autorizar`) já foi conferida por quem chama. */
export async function aplicarAcaoAcesso(conta: ContaAutenticada, pedido: Dados): Promise<Dados> {
  const cliente = clienteServidor();
  const assinanteId = txt(pedido.assinanteId);
  const tipo = txt(pedido.tipo);
  const justificativa = txt(pedido.justificativa).trim();
  if (justificativa.length < 10) throw recusar('Escreva uma justificativa com pelo menos 10 letras.');
  const instante = pedido.ate ? new Date(txt(pedido.ate)) : null;
  if (instante && Number.isNaN(instante.getTime())) throw recusar('Confira a data informada.');

  const [{ data: assinante, error: erroAssinante }, { data: linha, error: erroAssinatura }] = await Promise.all([
    cliente.from('assinantes').select('id').eq('id', assinanteId).maybeSingle(),
    cliente.from('assinaturas').select('*').eq('assinante_id', assinanteId).order('criado_em', { ascending: false }).limit(1).maybeSingle(),
  ]);
  conferir(erroAssinante);
  conferir(erroAssinatura);
  if (!assinante) throw new ErroApi('NAO_ENCONTRADO', 'Assinante não encontrado.');

  const atual = linha ? { situacao: txt(linha.situacao), vencimento: (linha.vencimento as string | null) ?? null } : null;
  const agora = new Date();
  const hoje = diaEmRecife(agora);
  const depois = calcularMudanca(tipo, atual, instante ? diaEmRecife(instante) : null, hoje);

  const mudanca: Dados = { ...depois };
  if (tipo === 'suspensao') mudanca.recorrente = false;
  if (tipo === 'liberacao_excepcional') {
    const planoId = txt(pedido.planoId) || txt(linha?.plano_id);
    const { data: plano, error } = await cliente.from('planos').select('id').eq('id', planoId).maybeSingle();
    conferir(error);
    if (!plano) throw recusar('Escolha o plano que será liberado.');
    Object.assign(mudanca, { plano_id: planoId, inicio: hoje, recorrente: false, cancelada_em: null, mudanca_programada: null });
  }
  const { error } = linha
    ? await cliente.from('assinaturas').update(mudanca).eq('id', linha.id as string)
    : await cliente.from('assinaturas').insert({ ...mudanca, assinante_id: assinanteId });
  conferir(error);

  const acao = {
    id: crypto.randomUUID(),
    assinanteId,
    tipo,
    justificativa,
    autor: { id: conta.usuario.id, nome: conta.nome },
    em: agora.toISOString(),
    antes: atual ?? { situacao: null, vencimento: null },
    depois,
  };
  await gravarRegistro('acessos', 'acoes', acao.id, acao, true);
  return acao;
}
