/**
 * Envia a fila local quando há sessão e conexão.
 * Silencioso por desenho: a fila guarda o que falhar, com o motivo.
 */
import { useEffect } from 'react';
import { sincronizacaoAutomatica } from '@/config/ambiente';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { sincronizarPendentes } from '@/services/sincronizacao';

export function useSincronizacaoAutomatica(): void {
  const { sessao, suporte } = useSessao();
  const { estado } = useConexao();

  useEffect(() => {
    // Na sessão de suporte nada é gravado em nome da conta atendida.
    if (!sincronizacaoAutomatica || !sessao || suporte || estado === 'offline') return;
    void sincronizarPendentes().catch(() => undefined);
  }, [sessao, suporte, estado]);
}
