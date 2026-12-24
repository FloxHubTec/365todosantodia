/**
 * Período grátis de 3 dias. O dia da entrada é o dia 1: quem entra em 23 usa 23, 24 e 25.
 *
 * Vira uma assinatura no plano "Período grátis", com vencimento no último dia. O bloqueio no
 * dia seguinte é o mesmo de qualquer assinatura vencida, sem rotina própria.
 */
import { registrarEvento } from './auditoria';
import { PLANO_GRATIS } from './checkout';
import { clienteServidor } from './clienteServidor';
import { assinanteDaConta, type ContaAutenticada } from './conta';
import { ErroApi } from './erros';

export const DIAS_GRATIS = 3;

/** Primeiro e último dia, no calendário de Recife. */
export function diasDoPeriodoGratis(agora: Date = new Date()): { inicio: string; vencimento: string } {
  const inicio = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(agora);
  const fim = new Date(`${inicio}T00:00:00Z`);
  fim.setUTCDate(fim.getUTCDate() + DIAS_GRATIS - 1);
  return { inicio, vencimento: fim.toISOString().slice(0, 10) };
}

function conferir(error: unknown): void {
  if (error) throw new ErroApi('INTERNO', 'Não foi possível começar seus 3 dias grátis agora. Tente de novo em instantes.', { causa: error });
}

/** O celular já foi usado em outra conta que passou pelo período grátis. */
async function celularJaUsou(usuarioId: string): Promise<boolean> {
  const cliente = clienteServidor();
  const { data: eu, error } = await cliente.from('usuarios').select('telefone').eq('id', usuarioId).maybeSingle();
  conferir(error);
  if (!eu?.telefone) return false;
  const { data: outros, error: erroOutros } = await cliente.from('usuarios').select('id').eq('telefone', eu.telefone).neq('id', usuarioId);
  conferir(erroOutros);
  if (!outros?.length) return false;
  const { data: assinantes, error: erroAssinantes } = await cliente.from('assinantes').select('id').in('usuario_id', outros.map((u) => u.id as string));
  conferir(erroAssinantes);
  if (!assinantes?.length) return false;
  const { data: usos, error: erroUsos } = await cliente.from('historico_assinaturas').select('id').eq('tipo', 'periodo_gratis').in('assinante_id', assinantes.map((a) => a.id as string)).limit(1);
  conferir(erroUsos);
  return Boolean(usos?.length);
}

export async function iniciarPeriodoGratis(conta: ContaAutenticada): Promise<{ inicio: string; vencimento: string }> {
  const assinante = conta.tipo === 'assinante' ? await assinanteDaConta(conta) : null;
  if (!assinante) throw new ErroApi('SEM_PERMISSAO', 'O período grátis é para contas de assinante.');
  const cliente = clienteServidor();

  const { data: atual, error } = await cliente.from('assinaturas').select('id, plano_id, situacao, inicio, vencimento').eq('assinante_id', assinante.id).order('criado_em', { ascending: false }).limit(1).maybeSingle();
  conferir(error);
  // Toque repetido ou duas abas: devolve o período que já começou.
  if (atual?.plano_id === PLANO_GRATIS) return { inicio: atual.inicio as string, vencimento: atual.vencimento as string };
  // Pendente é uma compra que não foi paga: ainda pode conhecer de graça.
  if (atual && atual.situacao !== 'pendente') throw new ErroApi('DADOS_INVALIDOS', 'Sua conta já tem ou já teve uma assinatura. Escolha um plano para continuar.');
  if (await celularJaUsou(conta.usuario.id)) throw new ErroApi('DADOS_INVALIDOS', 'Este celular já usou os 3 dias grátis. Escolha um plano para continuar.');

  const periodo = diasDoPeriodoGratis();
  const linha = { plano_id: PLANO_GRATIS, situacao: 'ativa', ...periodo, recorrente: false, condicoes: {} };
  const { error: erroGravar } = atual
    ? await cliente.from('assinaturas').update(linha).eq('id', atual.id as string).eq('situacao', 'pendente')
    : await cliente.from('assinaturas').insert({ ...linha, assinante_id: assinante.id });
  conferir(erroGravar);
  const { error: erroHistorico } = await cliente.from('historico_assinaturas').insert({ assinante_id: assinante.id, tipo: 'periodo_gratis', plano_para: PLANO_GRATIS });
  conferir(erroHistorico);

  await registrarEvento({
    categoria: 'acesso',
    acao: 'periodo_gratis_iniciado',
    ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
    alvoUsuarioId: conta.usuario.id,
    detalhe: 'Período grátis de 3 dias iniciado.',
    dados: periodo,
  });
  return periodo;
}

/** Registra a confirmação da pessoa. O WhatsApp não informa a um sistema externo quem está no grupo. */
export async function confirmarGrupo(conta: ContaAutenticada): Promise<{ ok: true }> {
  const assinante = conta.tipo === 'assinante' ? await assinanteDaConta(conta) : null;
  if (!assinante) throw new ErroApi('SEM_PERMISSAO', 'O período grátis é para contas de assinante.');
  // O filtro pelo plano grátis protege as condições de uma compra feita no meio do caminho.
  const { error } = await clienteServidor()
    .from('assinaturas')
    .update({ condicoes: { grupoConfirmadoEm: new Date().toISOString() } })
    .eq('assinante_id', assinante.id)
    .eq('plano_id', PLANO_GRATIS);
  if (error) throw new ErroApi('INTERNO', 'Não foi possível continuar agora. Tente de novo em instantes.', { causa: error });
  return { ok: true };
}
