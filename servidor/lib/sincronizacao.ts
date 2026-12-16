/**
 * Recebimento da fila de sincronização local.
 *
 * Idempotente por (usuário, operação). Quando a versão recebida é mais antiga
 * que a última guardada, a operação entra como conflito e as duas versões ficam
 * preservadas para resolução posterior.
 */
import { registrarEvento } from './auditoria';
import { clienteServidor } from './clienteServidor';
import type { ContaAutenticada } from './conta';
import { ErroApi } from './erros';

export const MAXIMO_POR_LOTE = 100;

export interface OperacaoSincronizacao {
  clienteOperacaoId: string;
  colecao: string;
  registroId: string;
  tipo: 'salvar' | 'remover';
  versao: number;
  criadaEm: string;
  dados: unknown;
}

export interface ResultadoSincronizacao {
  recebidas: string[];
  repetidas: string[];
  conflitos: string[];
  recusadas: string[];
}

/** Motivo da recusa, ou null quando a operação é válida. */
export function motivoDeRecusa(operacao: Partial<OperacaoSincronizacao>): string | null {
  if (typeof operacao.clienteOperacaoId !== 'string' || !/^[\w:.-]{8,200}$/.test(operacao.clienteOperacaoId)) return 'identificador';
  if (typeof operacao.colecao !== 'string' || !/^[a-z0-9_]{1,60}$/.test(operacao.colecao)) return 'colecao';
  if (typeof operacao.registroId !== 'string' || !operacao.registroId.trim() || operacao.registroId.length > 200) return 'registro';
  if (operacao.tipo !== 'salvar' && operacao.tipo !== 'remover') return 'tipo';
  if (typeof operacao.versao !== 'number' || !Number.isInteger(operacao.versao) || operacao.versao < 0) return 'versao';
  if (typeof operacao.criadaEm !== 'string' || Number.isNaN(Date.parse(operacao.criadaEm))) return 'data';
  if (operacao.tipo === 'salvar' && operacao.dados === undefined) return 'dados';
  return null;
}

export async function receberOperacoes(
  conta: ContaAutenticada,
  operacoes: OperacaoSincronizacao[],
): Promise<ResultadoSincronizacao> {
  if (operacoes.length > MAXIMO_POR_LOTE) {
    throw new ErroApi('DADOS_INVALIDOS', 'Envie a fila em lotes menores.');
  }

  const cliente = clienteServidor();
  const resultado: ResultadoSincronizacao = { recebidas: [], repetidas: [], conflitos: [], recusadas: [] };

  for (const operacao of operacoes) {
    if (motivoDeRecusa(operacao)) {
      resultado.recusadas.push(operacao.clienteOperacaoId ?? 'sem-identificador');
      continue;
    }

    const { data: existente } = await cliente
      .from('sincronizacao_operacoes')
      .select('id')
      .eq('usuario_id', conta.usuario.id)
      .eq('cliente_operacao_id', operacao.clienteOperacaoId)
      .maybeSingle();
    if (existente) {
      resultado.repetidas.push(operacao.clienteOperacaoId);
      continue;
    }

    const { data: anterior } = await cliente
      .from('sincronizacao_operacoes')
      .select('versao, dados')
      .eq('usuario_id', conta.usuario.id)
      .eq('colecao', operacao.colecao)
      .eq('registro_id', operacao.registroId)
      .order('versao', { ascending: false })
      .limit(1)
      .maybeSingle();

    const conflito =
      anterior && Number(anterior.versao) > operacao.versao
        ? { versao_servidor: anterior.versao, dados_servidor: anterior.dados }
        : null;

    const { error } = await cliente.from('sincronizacao_operacoes').insert({
      usuario_id: conta.usuario.id,
      cliente_operacao_id: operacao.clienteOperacaoId,
      colecao: operacao.colecao,
      registro_id: operacao.registroId,
      tipo: operacao.tipo,
      versao: operacao.versao,
      criada_em: operacao.criadaEm,
      dados: operacao.dados ?? null,
      situacao: conflito ? 'conflito' : 'recebida',
      conflito,
    });
    if (error) {
      resultado.recusadas.push(operacao.clienteOperacaoId);
      continue;
    }
    (conflito ? resultado.conflitos : resultado.recebidas).push(operacao.clienteOperacaoId);
  }

  await registrarEvento({
    categoria: 'sincronizacao',
    acao: 'fila_recebida',
    ator: { id: conta.usuario.id, nome: conta.nome, perfil: conta.tipo },
    alvoUsuarioId: conta.usuario.id,
    detalhe: 'Lote da fila de sincronização recebido.',
    dados: {
      recebidas: resultado.recebidas.length,
      repetidas: resultado.repetidas.length,
      conflitos: resultado.conflitos.length,
      recusadas: resultado.recusadas.length,
    },
  });

  return resultado;
}
