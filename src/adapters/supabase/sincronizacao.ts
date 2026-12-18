/**
 * Envio da fila local de sincronização ao servidor.
 *
 * Cada operação leva o registro correspondente e um identificador estável,
 * para o servidor não aplicar duas vezes. O que foi recebido sai da fila; o
 * que deu conflito ou foi recusado fica, com o motivo, para resolução.
 */
import { invalidarConsultas } from '@/lib/consulta';
import { abrirBanco } from '@/storage/bancoLocal';
import { listarPendentes } from '@/storage/filaSincronizacao';
import type { ServicoSincronizacao } from '../contratos';
import { clienteSupabase } from './cliente';
import { chamarServidor } from './servidor';

interface ResultadoDoLote {
  recebidas: string[];
  repetidas: string[];
  conflitos: string[];
  recusadas: string[];
}

const identificador = (colecao: string, registroId: string, criadaEm: string) => `${colecao}:${registroId}:${criadaEm}`;

export const sincronizacaoSupabase: ServicoSincronizacao = {
  async sincronizarPendentes() {
    const pendentes = await listarPendentes();
    if (pendentes.length === 0) return { enviados: 0, falhas: 0 };

    const banco = await abrirBanco();
    const operacoes = [];
    for (const operacao of pendentes) {
      const registro = await banco.get('registros', [operacao.colecao, operacao.registroId]);
      operacoes.push({
        clienteOperacaoId: identificador(operacao.colecao, operacao.registroId, operacao.criadaEm),
        colecao: operacao.colecao,
        registroId: operacao.registroId,
        tipo: operacao.tipo,
        versao: operacao.versao,
        criadaEm: operacao.criadaEm,
        dados: operacao.tipo === 'remover' ? null : (registro?.dados ?? null),
      });
    }

    const resultado = await chamarServidor<ResultadoDoLote>(clienteSupabase, '/api/sincronizacao', { operacoes });

    // Sai da fila o que o servidor recebeu ou já tinha.
    const concluidas = new Set([...resultado.recebidas, ...resultado.repetidas]);
    if (concluidas.size) invalidarConsultas();
    const pendentesPorChave = new Map(
      pendentes.map((operacao) => [identificador(operacao.colecao, operacao.registroId, operacao.criadaEm), operacao]),
    );
    for (const chave of concluidas) {
      const operacao = pendentesPorChave.get(chave);
      if (operacao?.chave !== undefined) await banco.delete('fila_sincronizacao', operacao.chave);
    }

    // O resto fica guardado com o motivo, sem perder a operação.
    const comProblema = new Set([...resultado.conflitos, ...resultado.recusadas]);
    for (const chave of comProblema) {
      const operacao = pendentesPorChave.get(chave);
      if (operacao?.chave === undefined) continue;
      await banco.put('fila_sincronizacao', {
        ...operacao,
        tentativas: operacao.tentativas + 1,
        ultimaFalha: resultado.conflitos.includes(chave)
          ? 'Conflito: existe uma versão mais nova no servidor.'
          : 'O servidor recusou esta operação.',
      });
    }

    return { enviados: concluidas.size, falhas: comProblema.size };
  },
};
