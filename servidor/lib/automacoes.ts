/**
 * Fila de comunicações no servidor.
 *
 * Só o canal do aplicativo grava de fato. E-mail e WhatsApp ficam parados até
 * haver provedor e credenciais oficiais, e exigem consentimento da pessoa.
 * Nunca se guarda diário, humor ou inferência sensível na fila.
 */
import { registrarEvento } from './auditoria';
import { clienteServidor } from './clienteServidor';
import { ErroApi } from './erros';

export interface ItemFila {
  chave: string;
  automacaoId: string | null;
  automacaoVersao: number;
  automacaoNome: string;
  destinatarioId: string;
  canal: 'app' | 'email' | 'whatsapp';
  modeloId: string | null;
  evento: Record<string, unknown>;
  programadaPara: string;
}

export function validarItemFila(item: Partial<ItemFila>): string | null {
  if (typeof item.chave !== 'string' || !/^[\w:.-]{8,200}$/.test(item.chave)) return 'chave';
  if (typeof item.destinatarioId !== 'string' || !/^[\w-]{36}$/.test(item.destinatarioId)) return 'destinatario';
  if (item.canal !== 'app' && item.canal !== 'email' && item.canal !== 'whatsapp') return 'canal';
  if (typeof item.programadaPara !== 'string' || Number.isNaN(Date.parse(item.programadaPara))) return 'data';
  if (!item.evento || typeof item.evento !== 'object' || Array.isArray(item.evento)) return 'evento';
  const texto = JSON.stringify(item.evento);
  if (/[—–]/.test(texto)) return 'evento';
  if (texto.length > 4000) return 'evento';
  return null;
}

export async function enfileirar(itens: ItemFila[], por: string): Promise<{ aceitos: number; repetidos: number; recusados: number }> {
  if (itens.length > 200) throw new ErroApi('DADOS_INVALIDOS', 'Envie a fila em lotes menores.');
  const cliente = clienteServidor();
  const resultado = { aceitos: 0, repetidos: 0, recusados: 0 };

  for (const item of itens) {
    if (validarItemFila(item)) {
      resultado.recusados++;
      continue;
    }
    const { data: existente } = await cliente
      .from('execucoes_automacao')
      .select('id')
      .eq('destinatario_id', item.destinatarioId)
      .eq('chave', item.chave)
      .maybeSingle();
    if (existente) {
      resultado.repetidos++;
      continue;
    }
    const { error } = await cliente.from('execucoes_automacao').insert({
      chave: item.chave,
      automacao_id: item.automacaoId,
      automacao_versao: item.automacaoVersao,
      automacao_nome: item.automacaoNome,
      destinatario_id: item.destinatarioId,
      canal: item.canal,
      modelo_id: item.modeloId,
      evento: item.evento,
      programada_para: item.programadaPara,
      status: item.canal === 'app' ? 'programado' : 'pendente',
    });
    if (error) {
      resultado.recusados++;
      continue;
    }
    resultado.aceitos++;
  }

  await registrarEvento({
    categoria: 'automacoes',
    acao: 'fila_enviada',
    ator: { id: '', nome: por, perfil: 'sistema' },
    detalhe: 'Lote da fila de automações recebido.',
    dados: { aceitos: resultado.aceitos, repetidos: resultado.repetidos, recusados: resultado.recusados },
  });
  return resultado;
}

/** Processa o canal do aplicativo. Texto vem do modelo; aqui só se grava o aviso. */
export async function processarFila(limite = 50): Promise<{ executados: number; aguardando: number; falhas: number }> {
  const cliente = clienteServidor();
  const agora = new Date().toISOString();
  const { data: itens, error } = await cliente
    .from('execucoes_automacao')
    .select('*')
    .eq('canal', 'app')
    .in('status', ['programado', 'pendente'])
    .lte('programada_para', agora)
    .order('programada_para')
    .limit(limite);
  if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar a fila.', { causa: error });

  let executados = 0;
  let aguardando = 0;
  let falhas = 0;

  for (const item of itens ?? []) {
    // Consentimento: comunicação não operacional só com preferência ligada.
    const { data: assinante } = await cliente
      .from('assinantes')
      .select('id')
      .eq('usuario_id', item.destinatario_id)
      .maybeSingle();
    const evento = item.evento as { natureza?: string };
    if (assinante && evento.natureza && evento.natureza !== 'operacional') {
      const { data: consentimento } = await cliente
        .from('registros_consentimento')
        .select('id')
        .eq('assinante_id', assinante.id)
        .eq('canal', 'app')
        .eq('ligado', true)
        .maybeSingle();
      if (!consentimento) {
        await cliente
          .from('execucoes_automacao')
          .update({ status: 'ignorado', motivo: 'Sem consentimento', atualizada_em: agora })
          .eq('id', item.id);
        aguardando++;
        continue;
      }
    }

    const { data: notificacao, error: erroNotificacao } = await cliente
      .from('notificacoes')
      .insert({
        id: crypto.randomUUID(),
        usuario_id: item.destinatario_id,
        titulo: 'Aviso do 365',
        texto: 'Você tem uma novidade no aplicativo.',
        destino: '/app/hoje',
      })
      .select('id')
      .single();
    if (erroNotificacao || !notificacao) {
      falhas++;
      continue;
    }

    const { error: erroExecucao } = await cliente
      .from('execucoes_automacao')
      .update({
        status: 'executado_simulacao',
        notificacao_id: notificacao.id,
        tentativas: Number(item.tentativas ?? 0) + 1,
        resultado: 'Aviso criado no aplicativo.',
        atualizada_em: agora,
      })
      .eq('id', item.id);
    if (erroExecucao) {
      falhas++;
      continue;
    }
    executados++;
  }

  return { executados, aguardando, falhas };
}
