/**
 * Avisos do assinante numa fonte única: o número no cabeçalho, a gaveta e a central (A17)
 * leem a mesma lista, então o contador nunca se desconecta dos dados (RN-06.5).
 */
import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { useSessao } from '@/contexts/SessaoContext';
import { useConsulta, type EstadoConsulta } from '@/hooks/useConsulta';
import { listarNotificacoes, marcarNotificacaoComoLida, marcarTodasNotificacoesComoLidas } from '@/services/notificacoes';
import type { Notificacao } from '@/types';

interface ValorNotificacoes {
  consulta: EstadoConsulta<Notificacao[]> & { recarregar: () => void };
  naoLidas: number;
  abrir: (n: Notificacao) => Promise<void>;
  marcarComoLida: (n: Notificacao) => Promise<void>;
  marcarTodas: () => Promise<void>;
}

const Contexto = createContext<ValorNotificacoes | null>(null);

export function ProvedorNotificacoes({ children }: { children: ReactNode }) {
  const { sessao } = useSessao();
  const { mostrar } = useAvisos();
  const navegar = useNavigate();
  const usuarioId = sessao?.usuario.id ?? '';
  const consulta = useConsulta(() => listarNotificacoes(usuarioId), [usuarioId]);
  const naoLidas = consulta.dados?.filter((n) => !n.lidaEm).length ?? 0;
  const { recarregar } = consulta;

  const marcarComoLida = useCallback(
    async (n: Notificacao) => {
      if (!n.lidaEm) await marcarNotificacaoComoLida(n.id);
      recarregar();
    },
    [recarregar],
  );
  const abrir = useCallback(
    async (n: Notificacao) => {
      await marcarComoLida(n);
      if (n.destino) void navegar(n.destino);
    },
    [marcarComoLida, navegar],
  );
  const marcarTodas = useCallback(async () => {
    await marcarTodasNotificacoesComoLidas(usuarioId);
    recarregar();
    mostrar({ tom: 'sucesso', mensagem: 'Todos os avisos foram marcados como lidos.' });
  }, [usuarioId, recarregar, mostrar]);

  const valor = useMemo(() => ({ consulta, naoLidas, abrir, marcarComoLida, marcarTodas }), [consulta, naoLidas, abrir, marcarComoLida, marcarTodas]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useNotificacoes(): ValorNotificacoes {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useNotificacoes precisa estar dentro de ProvedorNotificacoes.');
  return valor;
}
